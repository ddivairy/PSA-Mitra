import { requirePsaAdmin } from '@/lib/supabase/server-admin';

export const runtime = 'nodejs';
type Context = { params: Promise<{ id: string; documentId: string }> };

export async function GET(_request: Request, { params }: Context) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });
  const { id, documentId } = await params;

  const { data: application, error: appError } = await auth.db
    .from('partnership_applications')
    .select('id,partner_id')
    .eq('id', id)
    .maybeSingle();
  if (appError || !application) return Response.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });

  const [appDoc, partnerDoc] = await Promise.all([
    auth.db.from('partnership_application_documents').select('id,storage_path,file_name,application_id').eq('id', documentId).eq('application_id', id).maybeSingle(),
    application.partner_id
      ? auth.db.from('partner_documents').select('id,storage_path,name,organization_id').eq('id', documentId).eq('organization_id', application.partner_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const doc = appDoc.data
    ? { storage_path: appDoc.data.storage_path, file_name: appDoc.data.file_name }
    : partnerDoc.data
      ? { storage_path: partnerDoc.data.storage_path, file_name: partnerDoc.data.name }
      : null;

  if (!doc?.storage_path) return Response.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });

  const signed = await auth.db.storage.from('partner-documents').createSignedUrl(doc.storage_path, 300);
  if (signed.error || !signed.data?.signedUrl) return Response.json({ error: 'Gagal membuat tautan dokumen.' }, { status: 500 });

  return Response.json({ url: signed.data.signedUrl, expiresIn: 300, fileName: doc.file_name });
}
