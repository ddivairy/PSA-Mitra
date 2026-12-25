import { parseNotificationIds } from '@/lib/admin/notifications.mjs';
import { requirePartnerSession } from '@/lib/supabase/server-partner';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requirePartnerSession({ allowRevision: true });
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.db.from('notifications')
    .select('id,recipient_user_id,title,message,timestamp,read,link_type')
    .eq('recipient_user_id', auth.user.id)
    .order('timestamp', { ascending: false })
    .limit(100);
  if (error) return Response.json({ error: 'Gagal memuat notifikasi.' }, { status: 500 });
  return Response.json({
    notifications: (data || []).map((n) => ({
      id: n.id, recipientUserId: n.recipient_user_id, title: n.title, message: n.message,
      timestamp: n.timestamp, read: Boolean(n.read), linkType: n.link_type || undefined,
    })),
  });
}

export async function PATCH(request: Request) {
  const auth = await requirePartnerSession({ allowRevision: true });
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data notifikasi tidak valid.' }, { status: 400 }); }
  const parsed = parseNotificationIds(input);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const { error } = await auth.db.from('notifications')
    .update({ read: true })
    .in('id', parsed.ids)
    .eq('recipient_user_id', auth.user.id);
  if (error) return Response.json({ error: 'Gagal memperbarui notifikasi.' }, { status: 500 });
  return Response.json({ ok: true });
}
