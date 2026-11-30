import { requirePsaAdmin } from '@/lib/supabase/server-admin';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string; reportId: string }> };
const bucket = 'program-reports';

export async function GET(_request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id, reportId } = await params;
  const { data: report, error } = await auth.db.from('program_reports').select('id,storage_path,file_name').eq('id', reportId).eq('program_id', id).maybeSingle();
  if (error || !report?.storage_path) return Response.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
  const signed = await auth.db.storage.from(bucket).createSignedUrl(report.storage_path, 300);
  if (signed.error || !signed.data?.signedUrl) return Response.json({ error: 'Gagal membuat tautan laporan.' }, { status: 500 });
  return Response.json({ url: signed.data.signedUrl, expiresIn: 300, fileName: report.file_name }, { headers: { 'Cache-Control': 'no-store' } });
}
