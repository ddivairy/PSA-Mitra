import { notifyPartner } from '@/lib/notifications/create';
import { requirePsaAdmin } from '@/lib/supabase/server-admin';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data keputusan tidak valid.' }, { status: 400 }); }
  const decision = input.decision === 'approve' || input.decision === 'reject' ? input.decision : null;
  const notes = typeof input.notes === 'string' ? input.notes.trim().slice(0, 4000) : '';
  const expected = input.changes && typeof input.changes === 'object' && !Array.isArray(input.changes) ? input.changes : null;
  if (!decision || !expected) return Response.json({ error: 'Keputusan perubahan data tidak valid.' }, { status: 400 });
  if (decision === 'reject' && !notes) return Response.json({ error: 'Alasan penolakan wajib diisi.' }, { status: 400 });

  const { id } = await params;
  const { data, error } = await auth.db.rpc('review_partner_changes', {
    p_partner_id: id, p_approve: decision === 'approve', p_expected: expected, p_notes: notes,
    p_actor_id: auth.user.id, p_actor_name: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA',
  });
  if (error) {
    if (error.message.includes('changes_outdated')) return Response.json({ error: 'Mitra mengubah permintaannya. Muat ulang sebelum memutuskan.' }, { status: 409 });
    if (error.message.includes('no_pending_changes')) return Response.json({ error: 'Permintaan ini sudah diputuskan atau tidak ditemukan.' }, { status: 409 });
    console.error('[admin/partner-changes] review failed', error.code || 'unknown');
    return Response.json({ error: 'Keputusan perubahan data gagal disimpan.' }, { status: 500 });
  }
  const organization = Array.isArray(data) ? data[0] : data;

  // Profil pengguna disalin dari metadata Auth, jadi nama dan nomor PIC harus ikut diperbarui di sana.
  let accountSynced = true;
  if (decision === 'approve' && ('pic_name' in expected || 'pic_phone' in expected)) {
    const synced = await auth.db.auth.admin.updateUserById(organization.user_id, {
      user_metadata: { name: organization.pic_name, phone: organization.pic_phone },
    });
    if (synced.error) {
      accountSynced = false;
      console.error('[admin/partner-changes] account sync failed', synced.error.code || synced.error.status || 'unknown');
    }
  }

  await notifyPartner(auth.db, id, {
    title: decision === 'approve' ? 'Perubahan Data Disetujui' : 'Perubahan Data Ditolak',
    message: `Permintaan perubahan data organisasi Anda ${decision === 'approve' ? 'sudah disetujui dan berlaku' : 'belum dapat disetujui'}.${notes ? ` Catatan: ${notes}` : ''}`,
    linkType: 'partnership',
  });
  return Response.json({ ok: true, accountSynced });
}
