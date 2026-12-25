export const PROPOSAL_STATUSES = ['draft', 'submitted', 'under_review', 'revision_required', 'approved', 'rejected'];
export const PUBLICATION_STATUSES = ['draft', 'published', 'closed', 'archived'];
export const EXECUTION_STATUSES = ['planned', 'registration_open', 'registration_closed', 'selection', 'participants_announced', 'preparing', 'ongoing', 'pending_completion', 'completed', 'canceled'];
export const PROGRAM_FORMATS = ['offline', 'online', 'hybrid'];
export const PROGRAM_CATEGORIES = ['Pendidikan', 'Lingkungan', 'Kesehatan', 'Pemberdayaan Masyarakat', 'Teknologi & Digital'];

const asString = (value) => typeof value === 'string' ? value.trim() : '';
const asStringArray = (value, maxItems) => Array.isArray(value) ? value.map(asString).filter(Boolean).slice(0, maxItems) : [];
const isIsoDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

// Batas panjang mengikuti validasi proposal mitra, supaya admin bisa mengedit semua proposal yang sah.
export function validateProgramDetails(input, options = {}) {
  const today = options.today || new Date().toISOString().slice(0, 10);
  const title = asString(input.title);
  const category = asString(input.category);
  const summary = asString(input.summary);
  const description = asString(input.description);
  const objectives = asStringArray(input.objectives, 30);
  const format = asString(input.format);
  const province = asString(input.province);
  const city = asString(input.city);
  const address = asString(input.address);
  const startDate = asString(input.startDate);
  const endDate = asString(input.endDate);
  const schedule = asString(input.schedule);
  const targetQuota = Number(input.targetQuota);
  const requirements = asStringArray(input.requirements, 50);
  const accessibilityInfo = asString(input.accessibilityInfo);
  const deadline = asString(input.deadline);
  const picName = asString(input.picName);
  const picContact = asString(input.picContact);
  const image = asString(input.image);

  if (!title || title.length > 200) return { ok: false, error: 'Judul program wajib diisi dan maksimal 200 karakter.' };
  if (!PROGRAM_CATEGORIES.includes(category)) return { ok: false, error: 'Kategori program tidak valid.' };
  if (!summary || summary.length > 1500) return { ok: false, error: 'Ringkasan program wajib diisi dan maksimal 1500 karakter.' };
  if (!description || description.length > 12000) return { ok: false, error: 'Deskripsi program wajib diisi.' };
  if (!PROGRAM_FORMATS.includes(format)) return { ok: false, error: 'Format program tidak valid.' };
  if (!isIsoDate(startDate) || !isIsoDate(endDate) || !isIsoDate(deadline)) return { ok: false, error: 'Tanggal program/batas pendaftaran tidak valid.' };
  if (startDate > endDate) return { ok: false, error: 'Tanggal mulai tidak boleh setelah tanggal selesai.' };
  if (deadline > startDate) return { ok: false, error: 'Batas pendaftaran tidak boleh setelah tanggal mulai.' };
  if (deadline < today && deadline !== options.currentDeadline) return { ok: false, error: 'Batas pendaftaran tidak boleh di masa lalu.' };
  if (!schedule || schedule.length > 2000) return { ok: false, error: 'Jadwal program wajib diisi.' };
  if (!Number.isInteger(targetQuota) || targetQuota < 0 || targetQuota > 100000) return { ok: false, error: 'Kuota target tidak valid.' };
  if (!picName || picName.length > 120) return { ok: false, error: 'Nama PIC wajib diisi.' };
  if (!picContact || picContact.length > 200) return { ok: false, error: 'Kontak PIC wajib diisi.' };
  if (!image || image.length > 500) return { ok: false, error: 'Gambar program wajib diisi.' };

  return {
    ok: true,
    data: {
      title, category, summary, description, objectives, format,
      province: province || null, city: city || null, address: address || null,
      start_date: startDate, end_date: endDate, schedule,
      target_quota: targetQuota, requirements, accessibility_info: accessibilityInfo || null,
      deadline, pic_name: picName, pic_contact: picContact, image,
    },
  };
}

export function validateAdminProgramPatch(input, existing, options = {}) {
  const notes = asString(input.notes).slice(0, 4000);
  const proposalStatus = asString(input.proposalStatus);
  const publicationStatus = asString(input.publicationStatus);
  const executionStatus = asString(input.executionStatus);
  const hasDetailPatch = ['title','category','summary','description','objectives','format','province','city','address','startDate','endDate','schedule','targetQuota','requirements','accessibilityInfo','deadline','picName','picContact','image']
    .some((key) => Object.prototype.hasOwnProperty.call(input, key));

  if (proposalStatus && !PROPOSAL_STATUSES.includes(proposalStatus)) return { ok: false, error: 'Status proposal tidak valid.' };
  if (publicationStatus && !PUBLICATION_STATUSES.includes(publicationStatus)) return { ok: false, error: 'Status publikasi tidak valid.' };
  if (executionStatus && !EXECUTION_STATUSES.includes(executionStatus)) return { ok: false, error: 'Status pelaksanaan tidak valid.' };
  if (!proposalStatus && !publicationStatus && !executionStatus && !hasDetailPatch) return { ok: false, error: 'Tidak ada perubahan yang dikirim.' };
  if (executionStatus && (proposalStatus || publicationStatus || hasDetailPatch)) return { ok: false, error: 'Ubah status pelaksanaan secara terpisah.' };
  if (['revision_required', 'rejected'].includes(proposalStatus) && !notes) return { ok: false, error: 'Catatan wajib diisi untuk meminta revisi atau menolak proposal.' };
  if (executionStatus === 'canceled' && !notes) return { ok: false, error: 'Catatan pembatalan wajib diisi.' };

  let detailData = null;
  if (hasDetailPatch) {
    const merged = {
      title: input.title ?? existing.title,
      category: input.category ?? existing.category,
      summary: input.summary ?? existing.summary,
      description: input.description ?? existing.description,
      objectives: input.objectives ?? existing.objectives,
      format: input.format ?? existing.format,
      province: input.province ?? existing.province,
      city: input.city ?? existing.city,
      address: input.address ?? existing.address,
      startDate: input.startDate ?? existing.start_date,
      endDate: input.endDate ?? existing.end_date,
      schedule: input.schedule ?? existing.schedule,
      targetQuota: input.targetQuota ?? existing.target_quota,
      requirements: input.requirements ?? existing.requirements,
      accessibilityInfo: input.accessibilityInfo ?? existing.accessibility_info,
      deadline: input.deadline ?? existing.deadline,
      picName: input.picName ?? existing.pic_name,
      picContact: input.picContact ?? existing.pic_contact,
      image: input.image ?? existing.image,
    };
    const validated = validateProgramDetails(merged, { ...options, currentDeadline: existing.deadline });
    if (!validated.ok) return validated;
    detailData = validated.data;
  }

  const nextProposalStatus = proposalStatus || existing.proposal_status;
  const nextPublishedStatus = publicationStatus || existing.published_status;
  if (proposalStatus === 'approved' && !['submitted', 'under_review', 'revision_required', 'approved'].includes(existing.proposal_status)) {
    return { ok: false, error: 'Hanya proposal yang sudah diajukan atau sedang ditinjau yang dapat disetujui.' };
  }
  if (publicationStatus && publicationStatus !== 'draft' && nextProposalStatus !== 'approved') {
    return { ok: false, error: 'Status publikasi hanya dapat diubah untuk proposal yang sudah disetujui.' };
  }
  if (nextPublishedStatus === 'published') {
    const candidate = detailData || existing;
    const missing = [candidate.title, candidate.category, candidate.summary, candidate.description, candidate.schedule, candidate.pic_name, candidate.pic_contact, candidate.image]
      .some((value) => !String(value || '').trim());
    if (missing || !candidate.start_date || !candidate.end_date || !candidate.deadline || candidate.start_date > candidate.end_date || (publicationStatus === 'published' && candidate.deadline < (options.today || new Date().toISOString().slice(0, 10)))) {
      return { ok: false, error: 'Lengkapi informasi publik dan gunakan jadwal serta batas pendaftaran yang valid sebelum publikasi.' };
    }
  }

  return { ok: true, notes, proposalStatus, publicationStatus, executionStatus, detailData, hasDetailPatch };
}
