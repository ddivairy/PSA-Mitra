# PSA Partnership Platform

Platform kemitraan antara relawan dan organisasi mitra, dibangun dengan Next.js 16, Turbopack, Tailwind CSS 4, dan Supabase Postgres.

## Prasyarat

- Node.js 20.9 atau lebih baru
- npm
- Supabase CLI
- Docker untuk menjalankan Supabase lokal

## Konfigurasi lingkungan

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY` dari project Supabase lokal atau hosted.
3. Biarkan `SUPABASE_SERVICE_ROLE_KEY` hanya di server. Jangan menambahkan variabel itu dengan prefix `NEXT_PUBLIC_`.
4. Variabel Gmail bersifat opsional untuk email follow-up.
5. Jangan commit `.env.local`.

Ringkasan seluruh variabel dan fungsinya ada di `.env.example` dan `docs/AUDIT.md`.

## Menjalankan secara lokal

```bash
npm install
npm run supabase:start
npm run supabase:reset
npm run dev
```

`npm run supabase:reset` menghapus database lokal lalu menjalankan ulang semua migration, lalu memuat data contoh dari `supabase/seed.sql`.

Buka `http://localhost:3000` untuk beranda dan `http://localhost:3000/program` untuk katalog publik.

## Data dummy

Seed terakhir menyiapkan:

- 6 mitra terverifikasi
- 12 program dengan variasi kategori, format online/offline/hybrid, provinsi, kota, kuota, dan batas pendaftaran
- 11 program berstatus terbuka dan 1 program ditutup
- beberapa entri timeline publik

Setelah seed berhasil, statistik beranda harus menampilkan 11 program terbuka, 6 mitra terverifikasi, dan 8 provinsi. Angka tersebut dihitung dari data yang dikembalikan oleh `/api/public/directory`.

## Checklist produksi

- Jalankan hanya file migration di `supabase/migrations/`.
- Jangan jalankan `supabase/seed.sql` pada database production atau database existing yang tidak menghendaki data contoh.
- Kedua file seed lama, `20261015000001_seed_initial_data.sql` dan `20261120000000_seed_dummy_catalog.sql`, sudah dihapus dari urutan migration dan tidak boleh dipakai sebagai migration produksi.
- Terapkan `20261130000000_harden_public_directory_and_baseline_policies.sql` setelah migration sebelumnya, lalu verifikasi view publik tidak lagi mengekspos `pic_name` atau `pic_contact`.
- Terapkan `20261201000000_add_partnership_legal_consent.sql` setelah migration hardening. Kolom `privacy_consent_at` dan `legal_version` bersifat nullable sehingga pengajuan lama tetap valid.
- Set `NEXT_PUBLIC_NOINDEX=true` untuk staging atau preview dan `false` untuk rilis penuh.
- Halaman `/kebijakan-privasi` dan `/ketentuan-penggunaan` dibaca dari `content/legal/`. Perubahan isi dokumen perlu tinjauan hukum terlebih dahulu.
- Jangan menghapus data production dalam migration ini.

Untuk mengulang seed dari awal:

```bash
npm run supabase:reset
```

## Pemeriksaan

```bash
npm run lint
npm test
npm run build
```

Jika katalog publik menampilkan pesan `Konfigurasi katalog publik belum tersedia`, periksa kembali `NEXT_PUBLIC_SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local`, lalu gunakan tombol `Coba lagi` pada tampilan error.
