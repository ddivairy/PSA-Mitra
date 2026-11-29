import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { recordAuditLog } from '@/lib/audit/log';
import { validateBannerInput } from '@/lib/banner/validation.mjs';

export const runtime = 'nodejs';

const mapBanner = (b: any, db: any) => ({
  id: b.id,
  title: b.title,
  description: b.description || '',
  imagePath: b.image_path,
  imageUrl: b.image_path?.startsWith('http') ? b.image_path : db.storage.from('banners').getPublicUrl(b.image_path).data.publicUrl,
  altText: b.alt_text,
  linkUrl: b.link_url,
  programId: b.program_id || null,
  sortOrder: b.sort_order ?? 0,
  isActive: Boolean(b.is_active),
  startsAt: b.starts_at,
  endsAt: b.ends_at,
  createdBy: b.created_by || null,
  createdAt: b.created_at,
  updatedAt: b.updated_at,
});

export async function GET() {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { data, error } = await auth.db.from('banners').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false }).limit(200);
  if (error) return Response.json({ error: 'Gagal memuat banner.' }, { status: 500 });
  return Response.json({ banners: (data || []).map((b: any) => mapBanner(b, auth.db)) });
}

export async function POST(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  let input: Record<string, unknown>;
  try { input = await request.json(); } catch { return Response.json({ error: 'Data banner tidak valid.' }, { status: 400 }); }
  const validated = validateBannerInput(input);
  if (!validated.ok) return Response.json({ error: validated.error }, { status: 400 });

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const payload = { id, ...validated.data, created_by: auth.user.id, created_at: now, updated_at: now };
  const { data, error } = await auth.db.from('banners').insert(payload).select('*').single();
  if (error) return Response.json({ error: 'Gagal menambah banner.' }, { status: 500 });

  const audit = await recordAuditLog(auth.db, {
    actorId: auth.user.id, actorName: auth.user.user_metadata?.name || auth.user.email || 'Admin PSA', actorRole: 'admin',
    action: 'BANNER_CREATED', entityType: 'program', entityId: id, details: `Banner dibuat: ${validated.data.title}`, timestamp: now,
  });
  if (audit.error) console.error('Failed to save banner audit log:', audit.error.message);
  return Response.json({ banner: mapBanner(data, auth.db) }, { status: 201 });
}
