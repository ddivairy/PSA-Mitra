import { createServiceSupabase } from '@/lib/supabase/server-db';
import { isBannerActive } from '@/lib/banner/validation.mjs';

export const runtime = 'nodejs';

export async function GET() {
  const db = createServiceSupabase();
  if (!db) return Response.json({ banners: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } });

  const { data, error } = await db.from('banners')
    .select('id,title,description,image_path,alt_text,link_url,program_id,sort_order,is_active,starts_at,ends_at')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('[public-banners] failed to load banners', { message: error.message, code: error.code });
    return Response.json({ banners: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  }

  const now = new Date();
  const banners = (data || []).filter((b: any) => isBannerActive(b, now)).map((b: any) => {
    const image = b.image_path?.startsWith('http')
      ? b.image_path
      : db.storage.from('banners').getPublicUrl(b.image_path).data.publicUrl;
    return {
      id: b.id,
      title: b.title,
      description: b.description || '',
      image,
      alt: b.alt_text,
      linkUrl: b.link_url,
      programId: b.program_id || null,
    };
  });

  return Response.json({ banners }, { headers: { 'Cache-Control': 'no-store' } });
}
