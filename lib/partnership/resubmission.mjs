const COMPARED_FIELDS = [
  'organization_name', 'organization_type', 'sector', 'description', 'website', 'province', 'city', 'address',
  'pic_name', 'pic_role', 'pic_phone',
];

// Pemohon belum punya akun, jadi perbaikan dikirim lewat formulir publik yang sama.
// Pengajuan yang sudah menghasilkan akun diperbaiki dari portal mitra.
export function canResubmitApplication(existing) {
  return existing?.status === 'revision_required' && existing.account_status !== 'created';
}

// Hanya nama kolom, supaya log tidak memuat data pribadi.
export function changedApplicationFields(existing, next) {
  return COMPARED_FIELDS.filter((key) => String(existing?.[key] ?? '').trim() !== String(next?.[key] ?? '').trim());
}

export function buildRevisionRequestMessage({ picName, organizationName, notes, formUrl }) {
  return {
    subject: 'Pengajuan kemitraan PSA perlu diperbaiki',
    body: [
      `Halo ${picName},`,
      '',
      `Tim PSA sudah meninjau pengajuan kemitraan ${organizationName} dan membutuhkan perbaikan berikut:`,
      '',
      notes,
      '',
      'Untuk mengirim perbaikan, isi kembali formulir pengajuan dengan alamat email yang sama:',
      formUrl,
      '',
      'Pengajuan Anda akan diperbarui dan kembali masuk antrean peninjauan.',
      '',
      'Salam,',
      'Tim PSA Partnership Platform',
    ].join('\n'),
  };
}
