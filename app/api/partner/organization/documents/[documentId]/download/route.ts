import { requirePartnerSession } from '@/lib/supabase/server-partner';

export const runtime = 'nodejs';
type Context = { params: Promise<{ documentId: string }> };
const bucket = 'partner-documents';

export async function GET(_request: Request, { params }: Context) {
  const auth = await requirePartnerSession({ allowRevision:true });
  if ('error' in auth) return Response.json({ error:auth.error }, { status:auth.status });
  const { documentId } = await params;
  const { data: doc, error } = await auth.db.from('partner_documents').select('id,storage_path,name').eq('id',documentId).eq('organization_id',auth.orgId).maybeSingle();
  if (error || !doc?.storage_path) return Response.json({ error:'Dokumen tidak ditemukan.' }, { status:404 });
  const signed = await auth.db.storage.from(bucket).createSignedUrl(doc.storage_path,300);
  if (signed.error || !signed.data?.signedUrl) return Response.json({ error:'Gagal membuat tautan dokumen.' }, { status:500 });
  return Response.json({ url:signed.data.signedUrl, expiresIn:300, fileName:doc.name }, { headers:{ 'Cache-Control':'no-store' } });
}
