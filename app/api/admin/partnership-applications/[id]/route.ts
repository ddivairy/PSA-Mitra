import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { sendPartnerCredentialEmail, sendPartnerNotice } from '@/lib/email/send-partner-credential';
import { buildRevisionRequestMessage } from '@/lib/partnership/resubmission.mjs';
import { validatePartnershipDecision } from '@/lib/partnership/decision.mjs';
import { buildAuthCallbackRedirect, resolveAuthRedirectOrigin } from '@/lib/auth/site-url.mjs';
import { authDeliveryFailure } from '@/lib/auth/delivery-error.mjs';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

function safeCode(error: unknown) {
  if (error && typeof error === 'object') {
    const candidate = (error as { code?: unknown; status?: unknown }).code ?? (error as { status?: unknown }).status;
    if (typeof candidate === 'string' || typeof candidate === 'number') return String(candidate).slice(0, 40);
  }
  return 'unknown';
}

function authErrorCode(error: unknown) {
  if (!error || typeof error !== 'object') return null;
  const candidate = (error as { code?: unknown }).code;
  if (typeof candidate !== 'string' && typeof candidate !== 'number') return null;
  const normalized = String(candidate).trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  return normalized || null;
}

async function logCredentialFollowUp(db: any, params: {
  applicationId: string;
  organizationName: string;
  picName: string;
  email: string;
  phone: string;
  body: string;
  status: 'sent' | 'prepared' | 'failed';
  providerMessageId: string | null;
  errorMessage: string | null;
  createdBy: string;
  category?: 'approval' | 'revision';
  subject?: string;
}) {
  await db.from('follow_up_logs').insert({
    recipient_type: 'partner_application',
    recipient_id: params.applicationId,
    recipient_name: params.organizationName,
    recipient_email: params.email,
    recipient_phone: params.phone,
    channel: 'email',
    category: params.category || 'approval',
    subject: params.subject || 'Akun Mitra PSA Anda telah disetujui',
    body: params.body,
    status: params.status,
    provider_message_id: params.providerMessageId,
    error_message: params.errorMessage,
    sent_at: params.status === 'sent' ? new Date().toISOString() : null,
    created_by: params.createdBy,
  });
}

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: 'Data keputusan tidak valid.' }, { status: 400 });
  }
  const { id } = await params;
  const { data: application, error } = await auth.db.from('partnership_applications').select('*').eq('id', id).maybeSingle();
  if (error || !application) return Response.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
  const status = typeof input.status === 'string' ? input.status : '';
  const rawNotes = typeof input.notes === 'string' ? input.notes.slice(0, 4000) : '';
  const decision = validatePartnershipDecision(status, rawNotes);
  if (!decision.ok) return Response.json({ error: decision.error }, { status: 400 });
  const notes = decision.notes;
  if (status === 'approved' && ['rejected', 'withdrawn'].includes(application.status)) return Response.json({ error: 'Pengajuan yang ditolak atau ditarik tidak dapat disetujui. Minta calon mitra mengajukan kembali.' }, { status: 409 });
  if (status !== 'approved' && application.status === 'approved' && application.account_status === 'created') return Response.json({ error: 'Pengajuan yang sudah menghasilkan akun mitra tidak dapat diubah dari antrean review.' }, { status: 409 });

  if (status !== 'approved') {
    const updated = await auth.db.from('partnership_applications').update({ status, review_notes: notes || null, reviewed_by: auth.user.id, reviewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', id).eq('status', application.status).select('*').maybeSingle();
    if (updated.error) return Response.json({ error: 'Gagal menyimpan keputusan.' }, { status: 500 });
    if (!updated.data) return Response.json({ error: 'Status pengajuan berubah oleh admin lain. Muat ulang sebelum mengambil keputusan.' }, { status: 409 });
    await recordAuditLog(auth.db, {
      actorId: auth.user.id,
      actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA',
      actorRole: 'admin',
      action: `PARTNERSHIP_APPLICATION_${status.toUpperCase()}`,
      entityType: 'partnership',
      entityId: id,
      details: `Status pengajuan mitra diubah menjadi ${status}. Catatan: ${notes || '-'}`,
    });
    if (status !== 'revision_required') return Response.json({ application: updated.data });

    let formUrl = '';
    try {
      formUrl = `${resolveAuthRedirectOrigin(request.url)}/pengajuan-mitra`;
    } catch {
      return Response.json({ application: updated.data, emailDelivery: 'failed' });
    }
    const message = buildRevisionRequestMessage({
      picName: application.pic_name, organizationName: application.organization_name, notes, formUrl,
    });
    const mail = await sendPartnerNotice(application.pic_email, message.subject, message.body);
    await logCredentialFollowUp(auth.db, {
      applicationId: id, organizationName: application.organization_name, picName: application.pic_name,
      email: application.pic_email, phone: application.pic_phone, body: message.body,
      category: 'revision', subject: message.subject,
      status: mail.status, providerMessageId: mail.providerMessageId, errorMessage: mail.errorMessage,
      createdBy: auth.user.id,
    });
    return Response.json({ application: updated.data, emailDelivery: mail.status });
  }

  if (application.account_status === 'created' && application.auth_user_id && application.partner_id) {
    const { data: existingAccount } = await auth.db.auth.admin.getUserById(application.auth_user_id);
    const stillTemporary = existingAccount.user?.app_metadata?.must_change_password === true;
    return Response.json({
      application,
      accountAlreadyCreated: true,
      emailDelivery: stillTemporary ? 'unknown' : 'not_needed',
      message: stillTemporary
        ? 'Akun mitra sudah tertaut. Tautan akses one-time sebelumnya tidak ditampilkan ulang; gunakan reset akun bila diperlukan.'
        : 'Akun mitra sudah tertaut dan tidak dibuat ulang.',
    });
  }

  let redirectTo: string;
  try {
    redirectTo = buildAuthCallbackRedirect(request.url);
  } catch {
    return Response.json({ error: 'Konfigurasi URL aplikasi untuk tautan autentikasi belum valid.' }, { status: 503 });
  }

  const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const claim = await auth.db.from('partnership_applications').update({ account_status: 'creating', account_error: null, updated_at: new Date().toISOString() }).eq('id', id).or(`account_status.in.(not_created,failed),and(account_status.eq.creating,updated_at.lt.${cutoff})`).select('id').maybeSingle();
  if (claim.error || !claim.data) return Response.json({ error: 'Approval lain sedang memproses pengajuan ini. Muat ulang sebelum mencoba lagi.' }, { status: 409 });

  const userMetadata = { name: application.pic_name, phone: application.pic_phone };
  const { data: existingList, error: listError } = await auth.db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) {
    console.error('[admin/partnership-approval] user lookup failed', safeCode(listError));
    await auth.db.from('partnership_applications').update({ account_status: 'failed', account_error: 'Tidak dapat memeriksa akun Auth.' }).eq('id', id);
    return Response.json({ error: 'Tidak dapat memeriksa akun Auth.' }, { status: 500 });
  }
  const existing = (existingList.users as Array<{ id: string; email?: string; app_metadata: Record<string, unknown> }>).find(item => item.email?.toLowerCase() === application.pic_email.toLowerCase());
  let authUser = existing;
  let accountAlreadyCreated = false;

  if (existing && (existing.app_metadata?.partnership_application_id !== id || existing.app_metadata?.psa_role !== 'partner')) {
    const legacy = application.partner_id
      ? await auth.db.from('users').select('id,role,org_id').eq('email', application.pic_email).maybeSingle()
      : { data: null, error: null };
    if (legacy.data?.role === 'partner' && legacy.data.org_id === application.partner_id && existing.id === legacy.data.id) {
      const adopted = await auth.db.auth.admin.updateUserById(existing.id, { app_metadata: { ...existing.app_metadata, psa_role: 'partner', must_change_password: false, partnership_application_id: id } });
      if (adopted.error || !adopted.data.user) {
        console.error('[admin/partnership-approval] legacy claim failed', safeCode(adopted.error));
        return Response.json({ error: 'Akun lama cocok dengan organisasi tetapi claim mitra gagal diperbarui.' }, { status: 500 });
      }
      authUser = adopted.data.user;
      accountAlreadyCreated = true;
    } else {
      await auth.db.from('partnership_applications').update({ account_status: 'failed', account_error: 'Email telah digunakan akun yang tidak terhubung dengan pengajuan ini.' }).eq('id', id);
      return Response.json({ error: 'Email ini sudah dipakai akun lain. Hubungi admin utama untuk menghindari pengambilalihan akun.' }, { status: 409 });
    }
  }

  if (!authUser) {
    const invited = await auth.db.auth.admin.inviteUserByEmail(application.pic_email, { data: userMetadata, redirectTo });
    if (invited.error || !invited.data.user) {
      const code = authErrorCode(invited.error);
      console.error('[admin/partnership-approval] invite failed', safeCode(invited.error), 'application', id);
      await auth.db.from('partnership_applications').update({ account_status: 'failed', account_error: 'Undangan akun mitra gagal dibuat.' }).eq('id', id);
      return authDeliveryFailure(code, invited.error, 'Akun mitra gagal diundang. Pengajuan tetap dapat dicoba kembali.');
    }
    const claimed = await auth.db.auth.admin.updateUserById(invited.data.user.id, {
      app_metadata: { ...invited.data.user.app_metadata, psa_role: 'partner', must_change_password: true, partnership_application_id: id },
    });
    if (claimed.error || !claimed.data.user) {
      console.error('[admin/partnership-approval] invite claim failed', safeCode(claimed.error));
      await auth.db.from('partnership_applications').update({ account_status: 'failed', account_error: 'Claim akun mitra gagal disimpan.' }).eq('id', id);
      return Response.json({ error: 'Akun mitra terundang tetapi claim role gagal disimpan.' }, { status: 502 });
    }
    authUser = claimed.data.user;
  } else if (!accountAlreadyCreated) {
    const updated = await auth.db.auth.admin.updateUserById(authUser.id, {
      email_confirm: true,
      user_metadata: { ...(authUser as any).user_metadata, ...userMetadata },
      app_metadata: { ...authUser.app_metadata, psa_role: 'partner', must_change_password: true, partnership_application_id: id },
    });
    if (updated.error || !updated.data.user) {
      console.error('[admin/partnership-approval] existing claim failed', safeCode(updated.error));
      await auth.db.from('partnership_applications').update({ account_status: 'failed', auth_user_id: authUser.id, account_error: 'Claim akun mitra gagal disimpan.' }).eq('id', id);
      return Response.json({ error: 'Akun Auth ditemukan tetapi gagal diperbarui untuk undangan.' }, { status: 500 });
    }
    authUser = updated.data.user;
    const recovery = await auth.db.auth.resetPasswordForEmail(application.pic_email, { redirectTo });
    if (recovery.error) {
      const code = authErrorCode(recovery.error);
      console.error('[admin/partnership-approval] recovery delivery failed', safeCode(recovery.error), 'application', id);
      await auth.db.from('partnership_applications').update({ account_status: 'failed', auth_user_id: authUser.id, account_error: 'Tautan akses one-time gagal dikirim.' }).eq('id', id);
      return authDeliveryFailure(code, recovery.error, 'Akun mitra diperbarui tetapi tautan akses gagal dikirim.');
    }
  }

  const user = authUser;
  const partnerId = application.partner_id || crypto.randomUUID();
  const profile = await auth.db.from('users').upsert({ id: user.id, name: application.pic_name, email: application.pic_email, phone: application.pic_phone, role: 'partner', org_id: null, verified: true }, { onConflict: 'id' });
  if (profile.error) {
    await auth.db.from('partnership_applications').update({ account_status: 'failed', auth_user_id: user.id, account_error: 'Profil mitra gagal disimpan.' }).eq('id', id);
    return Response.json({ error: 'Akun terbuat, tetapi profil database gagal disimpan. Ulangi approval untuk memperbaiki tautan.' }, { status: 500 });
  }
  const org = await auth.db.from('partner_organizations').upsert({ id: partnerId, user_id: user.id, name: application.organization_name, type: application.organization_type, sector: application.sector, description: application.description || '', website: application.website || null, address: application.address || '', province: application.province, city: application.city, pic_name: application.pic_name, pic_role: application.pic_role, pic_phone: application.pic_phone, pic_email: application.pic_email, status: 'approved', review_notes: notes || null }, { onConflict: 'id' });
  if (org.error) {
    await auth.db.from('partnership_applications').update({ account_status: 'failed', auth_user_id: user.id, partner_id: partnerId, account_error: 'Profil organisasi gagal disimpan.' }).eq('id', id);
    return Response.json({ error: 'Akun terbuat, tetapi profil organisasi gagal ditautkan. Ulangi approval untuk memperbaiki.' }, { status: 500 });
  }
  const linked = await auth.db.from('users').update({ org_id: partnerId }).eq('id', user.id);
  if (linked.error) {
    await auth.db.from('partnership_applications').update({ account_status: 'failed', auth_user_id: user.id, partner_id: partnerId, account_error: 'Tautan profil mitra gagal disimpan.' }).eq('id', id);
    return Response.json({ error: 'Profil organisasi ada, tetapi tautan pengguna gagal disimpan. Ulangi approval untuk memperbaiki.' }, { status: 500 });
  }
  const done = await auth.db.from('partnership_applications').update({ status: 'approved', review_notes: notes || null, reviewed_by: auth.user.id, reviewed_at: new Date().toISOString(), auth_user_id: user.id, partner_id: partnerId, account_status: 'created', account_error: null, updated_at: new Date().toISOString() }).eq('id', id).select('*').single();
  if (done.error) return Response.json({ error: 'Akun dan organisasi terbuat, tetapi status pengajuan gagal diperbarui. Ulangi approval.' }, { status: 500 });

  let emailDelivery: 'sent' | 'prepared' | 'failed' | 'not_needed' = 'not_needed';
  const needsNotice = !accountAlreadyCreated || user.app_metadata?.must_change_password === true;
  if (needsNotice) {
    const mail = await sendPartnerCredentialEmail({
      to: application.pic_email,
      organizationName: application.organization_name,
      picName: application.pic_name,
    });
    emailDelivery = mail.status;
    await logCredentialFollowUp(auth.db, {
      applicationId: id,
      organizationName: application.organization_name,
      picName: application.pic_name,
      email: application.pic_email,
      phone: application.pic_phone,
      body: `Undangan akses one-time untuk akun mitra ${application.organization_name} telah diproses. Status pemberitahuan: ${mail.status}.`,
      status: mail.status,
      providerMessageId: mail.providerMessageId,
      errorMessage: mail.errorMessage,
      createdBy: auth.user.id,
    });
  }

  await recordAuditLog(auth.db, {
    actorId: auth.user.id,
    actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA',
    actorRole: 'admin',
    action: 'PARTNERSHIP_APPLICATION_APPROVED',
    entityType: 'partnership',
    entityId: id,
    details: `Pengajuan ${application.organization_name} disetujui, akun mitra ditautkan, status pemberitahuan: ${emailDelivery}.`,
  });

  return Response.json({
    application: done.data,
    accountAlreadyCreated,
    emailDelivery,
    message: 'Akun mitra disiapkan. Supabase mengirim tautan akses one-time ke email PIC.',
  });
}
