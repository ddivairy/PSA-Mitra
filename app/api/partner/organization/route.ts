import { requirePartnerSession } from '@/lib/supabase/server-partner';
import { recordAuditLog } from '@/lib/audit/log';

export const runtime = 'nodejs';
const textFields = ['name','sector','description','website','address','province','city','pic_name','pic_role','pic_phone','collaboration_reason','collaboration_objective','target_impact','offered_contribution','collaboration_period'] as const;
const types = ['corporate','foundation','community','university','school'];
const criticalWhenApproved = new Set(['name', 'pic_name', 'pic_role', 'pic_phone', 'sector', 'address']);

export async function PATCH(request: Request) {
  const auth = await requirePartnerSession({ allowRevision: true });
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data profil organisasi tidak valid.' }, { status: 400 }); }

  const { data: org, error: orgError } = await auth.db.from('partner_organizations').select('*').eq('id', auth.orgId).eq('user_id', auth.user.id).maybeSingle();
  if (orgError || !org) return Response.json({ error: 'Organisasi tidak ditemukan.' }, { status: 404 });

  const changes: Record<string, unknown> = {};
  const fieldMap: Record<string, string> = { picName: 'pic_name', picRole: 'pic_role', picPhone: 'pic_phone', collaborationReason: 'collaboration_reason', collaborationObjective: 'collaboration_objective', targetImpact: 'target_impact', offeredContribution: 'offered_contribution', collaborationPeriod: 'collaboration_period' };
  for (const key of textFields) {
    const camel = Object.entries(fieldMap).find(([, value]) => value === key)?.[0] || key;
    if (typeof input[camel] !== 'string') continue;
    const value = input[camel].trim();
    if (value.length > 5000) return Response.json({ error: 'Beberapa kolom profil terlalu panjang.' }, { status: 400 });
    changes[key] = value || null;
  }
  if (typeof input.type === 'string') {
    if (!types.includes(input.type)) return Response.json({ error: 'Jenis organisasi tidak valid.' }, { status: 400 });
    changes.type = input.type;
  }

  for (const required of ['name', 'sector', 'province', 'city', 'pic_name', 'pic_role', 'pic_phone']) {
    if (required in changes && !(changes[required] as string)?.trim()) {
      return Response.json({ error: 'Nama organisasi, sektor, wilayah, serta identitas PIC wajib diisi.' }, { status: 400 });
    }
  }
  if (typeof input.picEmail === 'string' && input.picEmail.trim().toLowerCase() !== auth.profile.email.toLowerCase()) {
    return Response.json({ error: 'Email login PIC tidak dapat diganti dari formulir profil. Hubungi admin untuk memperbarui identitas akun.' }, { status: 409 });
  }

  const resubmit = input.resubmit === true;
  if (resubmit && org.status !== 'revision_required') {
    return Response.json({ error: 'Pengajuan ini tidak sedang menunggu revisi.' }, { status: 409 });
  }

  const pendingCritical: Record<string, string> = {};
  if (org.status === 'approved') {
    for (const key of criticalWhenApproved) {
      const next = typeof changes[key] === 'string' ? String(changes[key]).trim() : '';
      const prev = typeof org[key] === 'string' ? String(org[key]).trim() : '';
      if (next && next !== prev) {
        pendingCritical[key] = next;
        delete changes[key];
      }
    }
  }

  const hasDirectChanges = Object.keys(changes).length > 0;
  const hasPendingCritical = Object.keys(pendingCritical).length > 0;
  if (!hasDirectChanges && !hasPendingCritical && !resubmit) {
    return Response.json({ error: 'Tidak ada perubahan profil.' }, { status: 400 });
  }

  let organization = org;
  if (hasDirectChanges) {
    const { data: updated, error } = await auth.db.from('partner_organizations').update(changes).eq('id', auth.orgId).eq('user_id', auth.user.id).select('*').single();
    if (error || !updated) {
      console.error('Partner organization update failed:', error?.message);
      return Response.json({ error: 'Profil organisasi gagal disimpan.' }, { status: 500 });
    }
    organization = updated;
  }

  if (hasPendingCritical) {
    const now = new Date().toISOString();
    const history = Array.isArray(organization.history) ? organization.history : [];
    const nextHistory = [...history, {
      timestamp: now,
      actor: auth.profile.name || auth.user.email || 'Mitra',
      action: 'Permintaan Perubahan Kritis Diajukan',
      details: `Perubahan memerlukan persetujuan admin: ${Object.keys(pendingCritical).join(', ')}.`,
    }];
    const note = `Permintaan perubahan kritis menunggu persetujuan admin: ${Object.entries(pendingCritical).map(([k, v]) => `${k}="${v}"`).join('; ')}`;
    const { data: updated, error } = await auth.db.from('partner_organizations')
      .update({ review_notes: note, history: nextHistory })
      .eq('id', auth.orgId).eq('user_id', auth.user.id)
      .select('*').single();
    if (error || !updated) return Response.json({ error: 'Permintaan perubahan kritis gagal dicatat.' }, { status: 500 });
    organization = updated;

    const audit = await recordAuditLog(auth.db, {
      actorName: auth.profile.name || auth.user.email || 'Mitra',
      actorRole: 'partner',
      action: 'PARTNER_CRITICAL_CHANGE_REQUESTED',
      entityType: 'partnership',
      entityId: auth.orgId!,
      details: `Mitra ${auth.orgName} mengajukan perubahan kritis: ${Object.keys(pendingCritical).join(', ')}.`,
    });
    if (audit.error) console.error('Partner critical change audit failed:', audit.error.message);

    const { data: admins } = await auth.db.from('users').select('id').in('role', ['admin', 'super_admin']);
    if (admins?.length) {
      await auth.db.from('notifications').insert(admins.map(admin => ({
        id: crypto.randomUUID(), recipient_user_id: admin.id,
        title: 'Permintaan Perubahan Data Mitra',
        message: `Mitra "${auth.orgName}" mengajukan perubahan data kritis yang memerlukan persetujuan admin.`,
        link_type: 'partnership', link_id: auth.orgId, read: false, created_at: now,
      })));
    }
  }

  if (resubmit) {
    const { error: resubmitError } = await auth.db.rpc('resubmit_partner_application', { p_partner_id: auth.orgId, p_user_id: auth.user.id });
    if (resubmitError) {
      console.error('Partner application resubmission failed:', resubmitError.message);
      return Response.json({ error: 'Profil tersimpan, tetapi pengajuan gagal dikirim ulang. Silakan coba lagi.' }, { status: 409 });
    }
    const refreshed = await auth.db.from('partner_organizations').select('*').eq('id', auth.orgId).single();
    if (refreshed.error) return Response.json({ error: 'Pengajuan terkirim, tetapi status profil gagal dimuat ulang.' }, { status: 500 });
    organization = refreshed.data;
  }

  if (hasDirectChanges || resubmit) {
    const audit = await recordAuditLog(auth.db, {
      actorName: auth.profile.name || auth.user.email || 'Mitra',
      actorRole: 'partner',
      action: resubmit ? 'PARTNER_PROFILE_RESUBMITTED' : 'PARTNER_PROFILE_UPDATED',
      entityType: 'partnership',
      entityId: auth.orgId!,
      details: resubmit ? 'Mitra mengirim ulang profil organisasi untuk review.' : 'Mitra memperbarui profil organisasi (field non-kritis).',
    });
    if (audit.error) console.error('Partner profile audit log failed:', audit.error.message);
  }

  return Response.json({ organization, pendingCriticalChanges: pendingCritical });
}
