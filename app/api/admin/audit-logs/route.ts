import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { sanitizeAuditDetails } from '@/lib/admin/role-management.mjs';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim();
  const action = (url.searchParams.get('action') || '').trim();
  const entityType = (url.searchParams.get('entityType') || '').trim();
  const actorRole = (url.searchParams.get('actorRole') || '').trim();
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 20)));
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

  let query = auth.db.from('audit_logs').select('id,timestamp,actor_name,actor_role,action,entity_type,entity_id,details', { count: 'exact' }).order('timestamp', { ascending: false });
  if (action) query = query.ilike('action', `%${action.replace(/[%_,]/g, '')}%`);
  if (entityType) query = query.eq('entity_type', entityType);
  if (actorRole) query = query.eq('actor_role', actorRole);
  if (q) {
    const safeQ = q.replace(/[%_,]/g, '');
    query = query.or(`action.ilike.%${safeQ}%,actor_name.ilike.%${safeQ}%,details.ilike.%${safeQ}%,entity_id.ilike.%${safeQ}%`);
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) return Response.json({ error: 'Gagal memuat audit log.' }, { status: 500 });

  return Response.json({
    logs: (data || []).map((log: any) => ({
      id: log.id,
      timestamp: log.timestamp,
      actorName: log.actor_name,
      actorRole: log.actor_role,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      details: sanitizeAuditDetails(log.details || ''),
    })),
    total: count || 0,
    limit,
    offset,
  });
}