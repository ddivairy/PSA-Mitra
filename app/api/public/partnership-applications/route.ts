import { createServiceSupabase } from '@/lib/supabase/server-db';
import { validateUploadedFile } from '@/lib/file-signature.mjs';
import { checkStorageQuota, releaseStorageQuota } from '@/lib/storage-quota.mjs';
import { checkFormTiming, checkRateLimit, clientIpFromHeaders, rateLimitResponse } from '@/lib/rate-limit.mjs';
import { hasLegalConsent, LEGAL_VERSION } from '@/lib/legal/consent.mjs';
import { canResubmitApplication, changedApplicationFields } from '@/lib/partnership/resubmission.mjs';
import { recordAuditLog } from '@/lib/audit/log';

export const runtime = 'nodejs';
const types = ['corporate', 'foundation', 'community', 'university', 'school'];
const documentLimit = 10 * 1024 * 1024;

type ServiceDb = NonNullable<ReturnType<typeof createServiceSupabase>>;

// Pengajuan yang diminta revisi diperbarui di tempat, bukan dibuat ulang, supaya riwayatnya tetap satu.
async function resubmitApplication(db: ServiceDb, existing: Record<string, any>, fields: Record<string, string>, file: File | null, bytes: Uint8Array | null) {
  const quotaKey = `partnership:${fields.pic_email}`;
  let path: string | null = null;
  const undoDocument = async () => {
    if (!path || !bytes) return;
    releaseStorageQuota(quotaKey, bytes.length);
    await db.from('partnership_application_documents').delete().eq('storage_path', path);
    await db.storage.from('partner-documents').remove([path]);
  };

  if (file && bytes) {
    path = `${existing.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const uploaded = await db.storage.from('partner-documents').upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploaded.error) {
      await undoDocument();
      return Response.json({ error: 'Dokumen gagal disimpan.' }, { status: 500 });
    }
    const saved = await db.from('partnership_application_documents').insert({ application_id: existing.id, file_name: file.name, storage_path: path, content_type: file.type, size_bytes: file.size });
    if (saved.error) {
      await undoDocument();
      return Response.json({ error: 'Catatan dokumen gagal disimpan.' }, { status: 500 });
    }
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await db.from('partnership_applications').update({
    ...fields, status: 'submitted', review_notes: null, reviewed_by: null, reviewed_at: null,
    privacy_consent_at: now, legal_version: LEGAL_VERSION, updated_at: now,
  }).eq('id', existing.id).eq('status', 'revision_required').select('id').maybeSingle();
  if (error || !updated) {
    await undoDocument();
    if (error) console.error('[public/partnership-applications] resubmit failed', error.code || 'unknown');
    return error
      ? Response.json({ error: 'Perbaikan pengajuan belum dapat disimpan.' }, { status: 500 })
      : Response.json({ error: 'Pengajuan aktif atau akun mitra dengan email ini sudah tersedia.' }, { status: 409 });
  }

  const changed = changedApplicationFields(existing, fields);
  const audit = await recordAuditLog(db, {
    actorName: fields.pic_name, actorRole: 'public', action: 'PARTNERSHIP_APPLICATION_RESUBMITTED',
    entityType: 'partnership', entityId: existing.id,
    details: `Pemohon mengirim perbaikan pengajuan. Kolom berubah: ${changed.join(', ') || 'tidak ada'}.${path ? ' Dokumen baru dilampirkan.' : ''}`,
  });
  if (audit.error) console.error('[public/partnership-applications] resubmit audit failed', audit.error.code || 'unknown');
  return Response.json({ ok: true, resubmitted: true });
}

export async function POST(request: Request) {
  const db = createServiceSupabase();
  if (!db) return Response.json({ error: 'Konfigurasi Supabase server belum lengkap.' }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: 'Form pengajuan tidak valid.' }, { status: 400 });
  }

  const get = (key: string) => String(form.get(key) || '').trim();
  const fields = {
    pic_name: get('picName'),
    organization_name: get('organizationName'),
    pic_email: get('email').toLowerCase(),
    pic_phone: get('phone'),
    organization_type: get('type'),
    sector: get('sector'),
    province: get('province'),
    city: get('city'),
    pic_role: get('picRole'),
    description: get('description'),
    website: get('website'),
    address: get('address'),
  };

  const limit = checkRateLimit('public-partnership', `${clientIpFromHeaders(request.headers)}:${fields.pic_email}`, { limit: 5, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit);

  const timing = checkFormTiming(form.get('company_fax'), form.get('submitted_at'));
  if (!timing.ok) return Response.json({ error: timing.error }, { status: 400 });

  if (!hasLegalConsent(form.get('legalConsentAccepted'))) {
    return Response.json({ error: 'Anda harus menyetujui Kebijakan Privasi dan Ketentuan Penggunaan sebelum mengirim.' }, { status: 400 });
  }

  if (!fields.pic_name || !fields.organization_name || !fields.pic_email || !fields.pic_phone || !fields.sector || !fields.province || !fields.city || !fields.pic_role || !types.includes(fields.organization_type) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.pic_email)) {
    return Response.json({ error: 'Lengkapi data wajib dan gunakan email yang valid.' }, { status: 400 });
  }

  const file = form.get('document');
  if (file && !(file instanceof File)) return Response.json({ error: 'Dokumen tidak valid.' }, { status: 400 });

  let bytes: Uint8Array | null = null;
  if (file instanceof File) {
    bytes = new Uint8Array(await file.arrayBuffer());
    const validation = validateUploadedFile(bytes, file.type, documentLimit);
    if (!validation.ok) return Response.json({ error: validation.error }, { status: 400 });
    const quotaKey = `partnership:${fields.pic_email}`;
    const quota = checkStorageQuota(quotaKey, bytes.length);
    if (!quota.allowed) return Response.json({ error: 'Batas unggahan dokumen untuk pengajuan ini sudah tercapai.' }, { status: 413 });
  }

  const { data: duplicate } = await db.from('partnership_applications').select('*').ilike('pic_email', fields.pic_email.replace(/[\\%_]/g, '\\$&')).in('status', ['submitted', 'under_review', 'revision_required', 'approved']).limit(1).maybeSingle();
  if (duplicate && duplicate.pic_email.toLowerCase() === fields.pic_email && canResubmitApplication(duplicate)) {
    return resubmitApplication(db, duplicate, fields, file instanceof File ? file : null, bytes);
  }
  if (duplicate) {
    if (bytes) releaseStorageQuota(`partnership:${fields.pic_email}`, bytes.length);
    return Response.json({ error: 'Pengajuan aktif atau akun mitra dengan email ini sudah tersedia.' }, { status: 409 });
  }

  const insertion = {
    ...fields,
    privacy_consent_at: new Date().toISOString(),
    legal_version: LEGAL_VERSION,
  };
  const { data: application, error } = await db.from('partnership_applications').insert(insertion).select('id').single();
  if (error || !application) {
    if (bytes) releaseStorageQuota(`partnership:${fields.pic_email}`, bytes.length);
    if (error?.code === '23505') return Response.json({ error: 'Pengajuan aktif atau akun mitra dengan email ini sudah tersedia.' }, { status: 409 });
    console.error('[public/partnership-applications] insert failed', error?.code || 'unknown');
    return Response.json({ error: 'Pengajuan belum dapat disimpan.' }, { status: 500 });
  }

  if (file instanceof File && bytes) {
    const quotaKey = `partnership:${fields.pic_email}`;
    const path = `${application.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const uploaded = await db.storage.from('partner-documents').upload(path, bytes, { contentType: file.type, upsert: false });
    if (uploaded.error) {
      releaseStorageQuota(quotaKey, bytes.length);
      await db.from('partnership_applications').delete().eq('id', application.id);
      return Response.json({ error: 'Dokumen gagal disimpan.' }, { status: 500 });
    }
    const saved = await db.from('partnership_application_documents').insert({ application_id: application.id, file_name: file.name, storage_path: path, content_type: file.type, size_bytes: file.size });
    if (saved.error) {
      releaseStorageQuota(quotaKey, bytes.length);
      await db.storage.from('partner-documents').remove([path]);
      await db.from('partnership_applications').delete().eq('id', application.id);
      return Response.json({ error: 'Catatan dokumen gagal disimpan.' }, { status: 500 });
    }
  }

  return Response.json({ ok: true }, { status: 201 });
}
