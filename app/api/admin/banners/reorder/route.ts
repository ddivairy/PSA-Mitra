import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { moveBanner } from '@/lib/banner/order.mjs';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data urutan tidak valid.' }, { status: 400 }); }
  const id = typeof input.id === 'string' ? input.id : '';
  const direction = input.direction === 'up' || input.direction === 'down' ? input.direction : null;
  if (!id || !direction) return Response.json({ error: 'Permintaan urutan tidak valid.' }, { status: 400 });

  const { data, error } = await auth.db.from('banners').select('id,sort_order,created_at').order('sort_order', { ascending: true }).order('created_at', { ascending: false }).limit(200);
  if (error || !data) return Response.json({ error: 'Gagal memuat urutan banner.' }, { status: 500 });
  const changes = moveBanner(data, id, direction);
  if (!changes) return Response.json({ error: 'Banner tidak ditemukan.' }, { status: 404 });
  if (!changes.length) return Response.json({ ok: true });

  const now = new Date().toISOString();
  const results = await Promise.all(changes.map((row) =>
    auth.db.from('banners').update({ sort_order: row.sort_order, updated_at: now }).eq('id', row.id)));
  if (results.some((result) => result.error)) return Response.json({ error: 'Gagal mengubah urutan banner.' }, { status: 500 });

  const audit = await recordAuditLog(auth.db, {
    actorId: auth.user.id, actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA', actorRole: 'admin',
    action: 'BANNER_REORDERED', entityType: 'program', entityId: id, details: `Banner dipindahkan ${direction}: ${id}`, timestamp: now,
  });
  if (audit.error) console.error('Failed to save banner reorder audit log:', audit.error.message);
  return Response.json({ ok: true });
}
