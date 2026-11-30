import { requirePsaAdmin } from '@/lib/supabase/server-admin';
import { validateUploadedFile } from '@/lib/file-signature.mjs';

export const runtime = 'nodejs';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: Request) {
  const auth = await requirePsaAdmin();
  if ('error' in auth) return Response.json({ error: auth.error }, { status: auth.status });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return Response.json({ error: 'Form unggah gambar tidak valid.' }, { status: 400 }); }
  const file = form.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'Pilih satu file gambar.' }, { status: 400 });
  const extension = MIME_EXTENSIONS[file.type];
  if (!extension) return Response.json({ error: 'Gunakan gambar JPEG, PNG, atau WebP maksimal 2 MB.' }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateUploadedFile(bytes, file.type, 2 * 1024 * 1024);
  if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });

  const path = `admin/${auth.user.id}/${crypto.randomUUID()}.${extension}`;
  const { data, error } = await auth.db.storage.from('program-media').upload(path, bytes, {
    contentType: file.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error || !data) {
    console.error('Admin program media upload failed:', error?.message);
    return Response.json({ error: 'Gambar gagal disimpan. Coba lagi.' }, { status: 503 });
  }
  const { data: publicUrl } = auth.db.storage.from('program-media').getPublicUrl(data.path);
  return Response.json({ imageUrl: publicUrl.publicUrl });
}
