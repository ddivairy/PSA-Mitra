import { createServiceSupabase } from '@/lib/supabase/server-db';

export const runtime = 'nodejs';

type SupabaseErrorFields = {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
};

function logSupabaseError(label: string, error: SupabaseErrorFields) {
  console.error(`[public-directory] ${label} ${JSON.stringify({
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  })}`);
}

export async function GET() {
  const db = createServiceSupabase();
  if (!db) return Response.json({ error: 'Konfigurasi katalog publik belum tersedia.' }, { status: 503 });
  const [programs, partners] = await Promise.all([
    db.from('published_program_directory').select('id,partner_id,partner_name,title,category,summary,description,objectives,format,province,city,address,start_date,end_date,schedule,target_quota,enrolled_count,requirements,accessibility_info,deadline,proposal_status,published_status,image,created_at,execution_status,public_announcement').order('created_at', { ascending: false }),
    db.from('approved_partner_directory').select('id,name,type,sector,description,website,province,city').order('name'),
  ]);
  if (programs.error || partners.error) {
    if (programs.error) logSupabaseError('published_program_directory', programs.error);
    if (partners.error) logSupabaseError('approved_partner_directory', partners.error);
    return Response.json({ error: 'Katalog publik gagal dimuat.' }, { status: 503 });
  }
  const ids = (programs.data || []).map(program => program.id);
  const timeline = ids.length ? await db.from('public_program_status_history').select('program_id,status,public_announcement,created_at').in('program_id', ids).order('created_at', { ascending: false }).limit(200) : { data: [], error: null };
  if (timeline.error) {
    logSupabaseError('public_program_status_history', timeline.error);
    return Response.json({ error: 'Riwayat publik program gagal dimuat.' }, { status: 503 });
  }
  const publicTimeline = (timeline.data || []).map(event => ({ program_id: event.program_id, status: event.status, announcement: event.public_announcement, created_at: event.created_at }));
  return Response.json({ programs: programs.data || [], partners: partners.data || [], timeline: publicTimeline }, { headers: { 'Cache-Control': 'no-store' } });
}
