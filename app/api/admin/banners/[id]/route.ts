import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { validateBannerInput } from '@/lib/banner/validation.mjs';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string }> };

const mapBanner = (b: any, db: any) => ({
  id: b.id, title: b.title, description: b.description || '', imagePath: b.image_path,
  imageUrl: b.image_path?.startsWith('http') ? b.image_path : db.storage.from('banners').getPublicUrl(b.image_path).data.publicUrl,
  altText: b.alt_text, linkUrl: b.link_url, programId: b.program_id || null, sortOrder: b.sort_order ?? 0,
  isActive: Boolean(b.is_active), startsAt: b.starts_at, endsAt: b.ends_at, createdBy: b.created_by || null,
  createdAt: b.created_at, updatedAt: b.updated_at,
});

export async function PATCH(request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data banner tidak valid.' }, { status: 400 }); }

  const { data: existing, error: readError } = await auth.db.from('banners').select('*').eq('id', id).maybeSingle();
  if (readError || !existing) return Response.json({ error: 'Banner tidak ditemukan.' }, { status: 404 });

  const merged = {
    title: input.title ?? existing.title,
    description: input.description ?? existing.description,
    imagePath: input.imagePath ?? existing.image_path,
    altText: input.altText ?? existing.alt_text,
    linkUrl: input.linkUrl ?? existing.link_url,
    programId: input.programId !== undefined ? input.programId : existing.program_id,
    sortOrder: input.sortOrder ?? existing.sort_order,
    isActive: input.isActive ?? existing.is_active,
    startsAt: input.startsAt !== undefined ? input.startsAt : existing.starts_at,
    endsAt: input.endsAt !== undefined ? input.endsAt : existing.ends_at,
  };
  const validated = validateBannerInput(merged);
  if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });

  const now = new Date().toISOString();
  const { data, error } = await auth.db.from('banners').update({ ...validated.data, updated_at: now }).eq('id', id).select('*').single();
  if (error) return Response.json({ error: 'Gagal memperbarui banner.' }, { status: 500 });

  const audit = await recordAuditLog(auth.db, {
    actorId: auth.user.id, actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA', actorRole: 'admin',
    action: 'BANNER_UPDATED', entityType: 'program', entityId: id, details: `Banner diperbarui: ${validated.data.title}`, timestamp: now,
  });
  if (audit.error) console.error('Failed to save banner audit log:', audit.error.message);
  return Response.json({ banner: mapBanner(data, auth.db) });
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const { data: existing } = await auth.db.from('banners').select('id,title,image_path').eq('id', id).maybeSingle();
  if (!existing) return Response.json({ error: 'Banner tidak ditemukan.' }, { status: 404 });

  const { error } = await auth.db.from('banners').delete().eq('id', id);
  if (error) return Response.json({ error: 'Gagal menghapus banner.' }, { status: 500 });

  const imagePath = String(existing.image_path || '');
  if (imagePath && !imagePath.startsWith('http')) {
    const { error: storageError } = await auth.db.storage.from('banners').remove([imagePath]);
    if (storageError) console.error('Failed to remove banner image:', storageError.message);
  }

  const audit = await recordAuditLog(auth.db, {
    actorId: auth.user.id, actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA', actorRole: 'admin',
    action: 'BANNER_DELETED', entityType: 'program', entityId: id, details: `Banner dihapus: ${existing.title}`, timestamp: new Date().toISOString(),
  });
  if (audit.error) console.error('Failed to save banner audit log:', audit.error.message);
  return Response.json({ ok: true });
}
