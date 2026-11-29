import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { normalizeRoleFilter } from '@/lib/admin/role-management.mjs';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const role = normalizeRoleFilter(url.searchParams.get('role') || '');
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50)));
  const offset = Math.max(0, Number(url.searchParams.get('offset') || 0));

  let query = auth.db.from('users').select('id,name,email,phone,role,verified,org_id,created_at', { count: 'exact' }).order('created_at', { ascending: false });
  if (role) query = query.eq('role', role);
  if (q) query = query.or(`name.ilike.%${q.replace(/[%_,]/g, '')}%,email.ilike.%${q.replace(/[%_,]/g, '')}%`);
  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) return Response.json({ error: 'Gagal memuat daftar pengguna.' }, { status: 500 });

  return Response.json({
    users: (data || []).map((u: any) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role, verified: Boolean(u.verified), orgId: u.org_id || undefined, createdAt: u.created_at })),
    total: count || 0,
    canManageRoles: auth.role === 'super_admin',
  });
}