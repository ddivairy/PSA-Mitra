import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { buildAuthCallbackRedirect } from '@/lib/auth/site-url.mjs';
import type { SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };
type PartnerAuthUser = { id: string; email?: string; app_metadata: Record<string, any> };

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

function authDeliveryFailure(code: string | null, fallback: string) {
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
    return Response.json(
      { error: 'Batas pengiriman email Supabase tercapai untuk alamat ini. Tunggu beberapa menit sebelum kirim ulang.', code },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  }
  return Response.json({ error: `${fallback}${code ? ` Kode: ${code}.` : ''}`, code }, { status: 502 });
}

async function findAuthUserByEmail(db: SupabaseClient, email: string): Promise<PartnerAuthUser | null> {
  for (let page = 1; ; page += 1) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const users = data.users as unknown as PartnerAuthUser[];
    const found = users.find(user => user.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (users.length < 1000) return null;
  }
}

export async function POST(request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const { data: organization, error: organizationError } = await auth.db.from('partner_organizations').select('*').eq('id', id).maybeSingle();
  if (organizationError || !organization) return Response.json({ error: 'Organisasi mitra tidak ditemukan.' }, { status: 404 });
  if (organization.status !== 'approved') return Response.json({ error: 'Akun hanya dapat dibuat untuk organisasi yang telah disetujui.' }, { status: 409 });

  let redirectTo: string;
  try {
    redirectTo = buildAuthCallbackRedirect(request.url);
  } catch {
    return Response.json({ error: 'Konfigurasi URL aplikasi untuk tautan autentikasi belum valid.' }, { status: 503 });
  }
  const userMetadata = { name: organization.pic_name, phone: organization.pic_phone };
  let user: PartnerAuthUser | null;
  let createdAccount = false;
  try {
    user = await findAuthUserByEmail(auth.db, organization.pic_email);
  } catch (error) {
    console.error('[admin/partner-account] user lookup failed', safeCode(error));
    return Response.json({ error: 'Gagal memeriksa akun Supabase Auth.' }, { status: 503 });
  }

  if (user && (user.app_metadata?.psa_role !== 'partner' || user.app_metadata?.partner_organization_id !== organization.id)) {
    const { data: existingProfile } = await auth.db.from('users').select('id,role,org_id').eq('email', organization.pic_email).maybeSingle();
    if (existingProfile?.role !== 'partner' || existingProfile.org_id !== organization.id || existingProfile.id !== user.id) {
      return Response.json({ error: 'Email PIC sudah dipakai akun yang tidak tertaut ke organisasi ini.' }, { status: 409 });
    }
  }

  if (!user) {
    const invited = await auth.db.auth.admin.inviteUserByEmail(organization.pic_email, { data: userMetadata, redirectTo });
    if (invited.error || !invited.data.user) {
      const code = authErrorCode(invited.error);
      console.error('[admin/partner-account] invite failed', safeCode(invited.error), 'org', organization.id);
      return authDeliveryFailure(code, 'Akun mitra gagal diundang di Supabase Auth.');
    }
    const claimed = await auth.db.auth.admin.updateUserById(invited.data.user.id, {
      app_metadata: { ...invited.data.user.app_metadata, psa_role: 'partner', must_change_password: true, partner_organization_id: organization.id },
    });
    if (claimed.error || !claimed.data.user) {
      console.error('[admin/partner-account] invite claim failed', safeCode(claimed.error));
      return Response.json({ error: 'Claim role akun mitra gagal disimpan.' }, { status: 502 });
    }
    user = claimed.data.user as PartnerAuthUser;
    createdAccount = true;
  } else {
    const updated = await auth.db.auth.admin.updateUserById(user.id, {
      user_metadata: { ...(user as any).user_metadata, ...userMetadata },
      app_metadata: { ...user.app_metadata, psa_role: 'partner', must_change_password: true, partner_organization_id: organization.id },
    });
    if (updated.error || !updated.data.user) {
      console.error('[admin/partner-account] claim failed', safeCode(updated.error));
      return Response.json({ error: 'Claim role akun mitra gagal disimpan.' }, { status: 500 });
    }
    user = updated.data.user as PartnerAuthUser;
    const recovery = await auth.db.auth.resetPasswordForEmail(organization.pic_email, { redirectTo });
    if (recovery.error) {
      const code = authErrorCode(recovery.error);
      console.error('[admin/partner-account] recovery delivery failed', safeCode(recovery.error), 'org', organization.id);
      return authDeliveryFailure(code, 'Akun diperbarui tetapi tautan akses one-time gagal dikirim.');
    }
  }

  const { data: linkedProfile, error: profileError } = await auth.db.from('users').select('id').eq('id', user.id).maybeSingle();
  if (profileError || !linkedProfile) return Response.json({ error: 'Akun Auth dibuat, tetapi profil belum tertaut. Terapkan migrasi auth profile sync lalu ulangi aksi ini.' }, { status: 503 });
  const profile = await auth.db.from('users').upsert({
    id: user.id, name: organization.pic_name, email: organization.pic_email.toLowerCase(), phone: organization.pic_phone,
    role: 'partner', org_id: organization.id, verified: true,
  }, { onConflict: 'id' });
  if (profile.error) return Response.json({ error: 'Akun dibuat, tetapi profil mitra gagal diperbarui.' }, { status: 500 });
  const linkedOrganization = await auth.db.from('partner_organizations').update({ user_id: user.id }).eq('id', organization.id);
  if (linkedOrganization.error) return Response.json({ error: 'Akun dan profil dibuat, tetapi tautan organisasi gagal diperbarui.' }, { status: 500 });
  const { data: relatedApps, error: appsError } = await auth.db.from('partnership_applications').select('id,partner_id,pic_email,account_status').eq('status', 'approved');
  if (appsError) return Response.json({ error: 'Akun disiapkan, tetapi status pengajuan gagal diperiksa.' }, { status: 500 });
  for (const app of relatedApps || []) {
    if (app.account_status && !['not_created', 'failed'].includes(app.account_status)) continue;
    const matchesOrg = app.partner_id === organization.id || (app.pic_email || '').trim().toLowerCase() === (organization.pic_email || '').trim().toLowerCase();
    if (!matchesOrg) continue;
    const synced = await auth.db.from('partnership_applications').update({ auth_user_id: user.id, partner_id: organization.id, account_status: 'created', account_error: null, updated_at: new Date().toISOString() }).eq('id', app.id);
    if (synced.error) return Response.json({ error: 'Akun disiapkan, tetapi status pengajuan gagal disinkronkan. Ulangi aksi ini.' }, { status: 500 });
  }
  await auth.db.from('audit_logs').insert({
    id: crypto.randomUUID(), actor_name: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA', actor_role: 'admin',
    action: createdAccount ? 'PARTNER_AUTH_ACCOUNT_CREATED' : 'PARTNER_AUTH_ACCOUNT_LINKED', entity_type: 'user', entity_id: user.id,
    details: `Akun mitra ${organization.name} ditautkan dengan organisasi ${organization.id}.`,
  });
  return Response.json({
    ok: true,
    accountAlreadyExisted: !createdAccount,
    message: 'Akun mitra disiapkan. Supabase mengirim tautan akses one-time ke email PIC.',
  });
}
