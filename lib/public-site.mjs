export const PUBLIC_PATHS = [
  '/',
  '/tentang',
  '/program',
  '/mitra-terdaftar',
  '/menjadi-mitra',
  '/pengajuan-mitra',
  '/daftar-relawan',
  '/kebijakan-privasi',
  '/ketentuan-penggunaan',
];

/** Origin publik dari NEXT_PUBLIC_APP_URL, atau null bila kosong/tidak valid agar build tidak gagal. */
export function resolvePublicOrigin(configured = process.env.NEXT_PUBLIC_APP_URL) {
  try {
    const parsed = new URL((configured ?? '').trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.origin : null;
  } catch {
    return null;
  }
}
