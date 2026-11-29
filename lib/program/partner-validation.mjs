export const PARTNER_PROGRAM_CATEGORIES = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];
export const PARTNER_PROGRAM_FORMATS = ['online', 'offline', 'hybrid'];
export const PARTNER_EDITABLE_PROPOSAL_STATUSES = ['draft', 'revision_required'];
export const PARTNER_PROGRAM_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const PARTNER_PROGRAM_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const asString = (value) => typeof value === 'string' ? value.trim() : '';
const asOptionalString = (value) => {
  const trimmed = asString(value);
  return trimmed ? trimmed : null;
};
const asStringArray = (value, maxItems = 30, maxLen = 500) => {
  if (!Array.isArray(value)) return [];
  return value
    .map(asString)
    .filter(Boolean)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLen));
};
const isIsoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export function canPartnerEditProposal(status) {
  return PARTNER_EDITABLE_PROPOSAL_STATUSES.includes(status);
}

export function isPartnerProgramOwner(programPartnerId, orgId) {
  return Boolean(programPartnerId) && Boolean(orgId) && String(programPartnerId) === String(orgId);
}

export function validatePartnerProgramImageUpload(file) {
  if (!file || typeof file.type !== 'string' || typeof file.size !== 'number') {
    return { ok: false, error: 'Pilih satu file gambar.' };
  }
  if (!PARTNER_PROGRAM_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: 'Gunakan gambar JPG, PNG, atau WebP.' };
  }
  if (file.size < 1 || file.size > PARTNER_PROGRAM_IMAGE_MAX_BYTES) {
    return { ok: false, error: 'Ukuran gambar maksimal 2 MB.' };
  }
  return { ok: true };
}

export function isAllowedPartnerProgramImage(url, orgId) {
  if (typeof url !== 'string') return false;
  const value = url.trim();
  if (!value) return false;
  if (/^\/images\/[a-zA-Z0-9._/-]+$/.test(value)) return true;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const allowedHost = host === 'localhost' || host.endsWith('.supabase.co') || host.endsWith('.supabase.in');
    if (!allowedHost) return false;
    const encodedOrgId = orgId ? encodeURIComponent(String(orgId)) : null;
    return Boolean(encodedOrgId)
      && parsed.pathname.includes('/storage/v1/object/public/program-media/')
      && parsed.pathname.includes(`/${encodedOrgId}/`);
  } catch {
    return false;
  }
}

export function validatePartnerProgramPayload(input, options = {}) {
  const today = options.today || new Date().toISOString().slice(0, 10);
  const orgId = options.orgId;
  const minQuota = Number.isInteger(options.minQuota) && options.minQuota >= 0 ? options.minQuota : 0;
  const saveAs = input.saveAs === 'draft' ? 'draft' : 'submitted';

  const title = asString(input.title);
  const category = asString(input.category);
  const summary = asString(input.summary);
  const description = asString(input.description);
  const objectives = asStringArray(input.objectives, 30, 500);
  const format = asString(input.format);
  const province = asOptionalString(input.province);
  const city = asOptionalString(input.city);
  const address = asOptionalString(input.address);
  const startDate = asString(input.startDate);
  const endDate = asString(input.endDate || input.startDate);
  const schedule = asString(input.schedule);
  const targetQuota = Number(input.targetQuota);
  const requirements = asStringArray(input.requirements, 50, 500);
  const accessibilityInfo = asOptionalString(input.accessibilityInfo);
  const deadline = asString(input.deadline);
  const picName = asString(input.picName);
  const picContact = asString(input.picContact);
  const image = asString(input.image);

  if (!title || title.length > 200) return { ok: false, error: 'Judul program wajib diisi dan maksimal 200 karakter.' };
  if (!PARTNER_PROGRAM_CATEGORIES.includes(category)) return { ok: false, error: 'Kategori program tidak valid.' };
  if (!summary || summary.length > 1500) return { ok: false, error: 'Ringkasan program wajib diisi dan maksimal 1500 karakter.' };
  if (!description || description.length > 12000) return { ok: false, error: 'Deskripsi program wajib diisi.' };
  if (!PARTNER_PROGRAM_FORMATS.includes(format)) return { ok: false, error: 'Format program tidak valid.' };
  if (!isIsoDate(startDate) || !isIsoDate(endDate) || !isIsoDate(deadline)) return { ok: false, error: 'Tanggal mulai, selesai, atau batas pendaftaran tidak valid.' };
  if (startDate > endDate) return { ok: false, error: 'Tanggal mulai tidak boleh setelah tanggal selesai.' };
  if (deadline > startDate) return { ok: false, error: 'Batas pendaftaran tidak boleh setelah tanggal mulai program.' };
  if (saveAs === 'submitted' && deadline < today) return { ok: false, error: 'Batas pendaftaran tidak boleh di masa lalu saat proposal diajukan.' };
  if (!schedule || schedule.length > 2000) return { ok: false, error: 'Jadwal program wajib diisi.' };
  if (!Number.isInteger(targetQuota) || targetQuota < minQuota || targetQuota > 100000) {
    return { ok: false, error: minQuota > 0 ? `Kuota target minimal ${minQuota} sesuai relawan terdaftar.` : 'Kuota target tidak valid.' };
  }
  if (format !== 'online' && (!province || !city)) return { ok: false, error: 'Provinsi dan kota wajib diisi untuk program offline/hybrid.' };
  if (!picName || picName.length > 120) return { ok: false, error: 'Nama PIC wajib diisi.' };
  if (!picContact || picContact.length > 200) return { ok: false, error: 'Kontak PIC wajib diisi.' };
  if (!isAllowedPartnerProgramImage(image, orgId)) return { ok: false, error: 'Gambar program tidak valid atau bukan milik organisasi Anda.' };

  return {
    ok: true,
    saveAs,
    data: {
      title,
      category,
      summary,
      description,
      objectives,
      format,
      province: format === 'online' ? null : province,
      city: format === 'online' ? null : city,
      address: format === 'offline' ? address : null,
      start_date: startDate,
      end_date: endDate,
      schedule,
      target_quota: targetQuota,
      requirements,
      accessibility_info: accessibilityInfo,
      deadline,
      pic_name: picName,
      pic_contact: picContact,
      image,
    },
  };
}

export function getPartnerProposalStatusAfterSave(existingStatus, saveAs) {
  if (saveAs === 'draft') return existingStatus === 'revision_required' ? 'revision_required' : 'draft';
  return 'submitted';
}
