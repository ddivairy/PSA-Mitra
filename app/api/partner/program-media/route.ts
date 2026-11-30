import { requirePartnerSession } from '@/lib/supabase/server-partner';
import { validateUploadedFile } from '@/lib/file-signature.mjs';
import { PARTNER_PROGRAM_IMAGE_MAX_BYTES, validatePartnerProgramImageUpload } from '@/lib/program/partner-validation.mjs';

export const runtime = 'nodejs';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: Request) {
  const auth = await requirePartnerSession();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return Response.json({ error: 'Form unggah gambar tidak valid.' }, { status: 400 }); }

  const file = form.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'Pilih satu file gambar.' }, { status: 400 });

  const validation = validatePartnerProgramImageUpload({ type: file.type, size: file.size });
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });

  const extension = MIME_EXTENSIONS[file.type];
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signatureValidation = validateUploadedFile(bytes, file.type, PARTNER_PROGRAM_IMAGE_MAX_BYTES);
  if (!signatureValidation.ok) return Response.json({ error: signatureValidation.error }, { status: 400 });

  const path = `${auth.orgId}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await auth.db.storage.from('program-media').upload(path, bytes, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error || !data) {
    console.error('Program media upload failed:', error?.message);
    return Response.json({ error: 'Gambar gagal disimpan. Coba lagi.' }, { status: 503 });
  }

  const { data: publicUrl } = auth.db.storage.from('program-media').getPublicUrl(data.path);
  return Response.json({ imageUrl: publicUrl.publicUrl });
}
