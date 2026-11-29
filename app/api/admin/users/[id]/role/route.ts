import { requireSuperAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { validateRoleChange } from '@/lib/admin/role-management.mjs';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requireSuperAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;

  let body: { role?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: 'Format permintaan tidak valid.' }, { status: 400 }); }
  const nextRole = typeof body.role === 'string' ? body.role.trim() : '';
  if (!nextRole) return Response.json({ error: 'Role target wajib dipilih.' }, { status: 400 });

  const { data: targetUser, error: targetError } = await auth.db.from('users').select('id,name,email,role,org_id').eq('id', id).maybeSingle();
  if (targetError) return Response.json({ error: 'Gagal memuat pengguna target.' }, { status: 500 });

  const { count: superAdminCount } = await auth.db.from('users').select('id', { count: 'exact', head: true }).eq('role', 'super_admin');
  const decision = validateRoleChange({ actorId: auth.user.id, targetUser, nextRole, superAdminCount: superAdminCount || 0 });
  if (!decision.ok) return Response.json({ error: decision.error }, { status: decision.status });

  const { error: authUpdateError } = await auth.db.auth.admin.updateUserById(id, {
    app_metadata: { psa_role: nextRole },
  });
  if (authUpdateError) return Response.json({ error: 'Gagal memperbarui role di Supabase Auth metadata.' }, { status: 500 });

  const { data: updated, error: profileError } = await auth.db.from('users')
    .update({ role: nextRole })
    .eq('id', id)
    .select('id,name,email,role,org_id,verified,created_at')
    .maybeSingle();
  if (profileError || !updated) {
    // best-effort rollback metadata to previous role
    await auth.db.auth.admin.updateUserById(id, { app_metadata: { psa_role: targetUser!.role } });
    return Response.json({ error: 'Role metadata diperbarui, tetapi sinkronisasi profil gagal. Coba lagi.' }, { status: 500 });
  }

  const audit = await recordAuditLog(auth.db, {
    actorName: auth.profile?.name || auth.user.email || 'Super Admin',
    actorRole: 'super_admin',
    action: 'USER_ROLE_UPDATED',
    entityType: 'user',
    entityId: id,
    details: `Role pengguna ${updated.email} diubah dari ${targetUser!.role} menjadi ${nextRole}.`,
  });
  if (audit.error) console.error('User role audit log failed:', audit.error.message);

  return Response.json({
    ok: true,
    user: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, verified: Boolean(updated.verified), orgId: updated.org_id || undefined, createdAt: updated.created_at },
    requiresRelogin: true,
  });
}