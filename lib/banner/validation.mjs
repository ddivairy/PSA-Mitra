const asString = (value) => typeof value === 'string' ? value.trim() : '';
const isIsoDateTime = (value) => !Number.isNaN(Date.parse(value));

export function validateBannerLinkUrl(value) {
  const linkUrl = asString(value);
  if (!linkUrl) return { ok: false, error: 'URL tautan wajib diisi.' };
  if (linkUrl.startsWith('/')) {
    if (linkUrl.startsWith('//')) return { ok: false, error: 'URL tautan internal tidak valid.' };
    return { ok: true, value: linkUrl };
  }
  let parsed;
  try { parsed = new URL(linkUrl); } catch { return { ok: false, error: 'URL tautan tidak valid.' }; }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'URL tautan harus berupa path internal (/) atau https.' };
  }
  return { ok: true, value: parsed.toString() };
}

export function validateBannerInput(input, options = {}) {
  const title = asString(input.title);
  const description = asString(input.description);
  const imagePath = asString(input.imagePath);
  const altText = asString(input.altText);
  const linkUrlResult = validateBannerLinkUrl(input.linkUrl);
  const programId = asString(input.programId) || null;
  const sortOrder = Number.isInteger(input.sortOrder) ? input.sortOrder : 0;
  const isActive = typeof input.isActive === 'boolean' ? input.isActive : true;
  const startsAt = asString(input.startsAt);
  const endsAt = asString(input.endsAt);

  if (!title || title.length > 160) return { ok: false, error: 'Judul banner wajib diisi dan maksimal 160 karakter.' };
  if (description.length > 400) return { ok: false, error: 'Deskripsi banner maksimal 400 karakter.' };
  if (!imagePath || imagePath.length > 500) return { ok: false, error: 'Gambar banner wajib diisi.' };
  if (!altText || altText.length > 200) return { ok: false, error: 'Alt text wajib diisi dan maksimal 200 karakter.' };
  if (!linkUrlResult.ok) return linkUrlResult;
  if (programId && programId.length > 100) return { ok: false, error: 'Program terkait tidak valid.' };
  if (sortOrder < -10000 || sortOrder > 10000) return { ok: false, error: 'Urutan banner tidak valid.' };
  if (startsAt && !isIsoDateTime(startsAt)) return { ok: false, error: 'Waktu mulai tayang tidak valid.' };
  if (endsAt && !isIsoDateTime(endsAt)) return { ok: false, error: 'Waktu selesai tayang tidak valid.' };
  if (startsAt && endsAt && Date.parse(startsAt) > Date.parse(endsAt)) return { ok: false, error: 'Waktu mulai tidak boleh setelah waktu selesai.' };

  return {
    ok: true,
    data: {
      title,
      description,
      image_path: imagePath,
      alt_text: altText,
      link_url: linkUrlResult.value,
      program_id: programId,
      sort_order: sortOrder,
      is_active: isActive,
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
    },
  };
}

export function isBannerActive(banner, now = new Date()) {
  if (!banner?.is_active) return false;
  const nowMs = now.getTime();
  if (banner.starts_at && nowMs < Date.parse(banner.starts_at)) return false;
  if (banner.ends_at && nowMs > Date.parse(banner.ends_at)) return false;
  return true;
}
