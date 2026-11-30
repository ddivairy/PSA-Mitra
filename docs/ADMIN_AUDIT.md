# Audit Panel Admin & Portal Mitra

Tanggal audit: 2026-11-27
Ruang lingkup: Admin panel, portal mitra, penyimpanan file, audit log, dan celah keamanan terkait.

## Ringkasan Eksekutif

Fondasi admin/mitra sudah tersedia pada route handler App Router dan workspace client. Undangan atau recovery akun mitra kini otomatis lewat Supabase Admin API, signed URL dokumen dibuat on-demand, dan password deterministik sudah dihapus. Gap yang tersisa terutama pada verifikasi migrasi produksi dan pengujian alur antarmitra.

## Tabel Evaluasi Kebutuhan

| No | Kebutuhan | Status | Endpoint Terkait | File Terkait | Keterangan & Kesenjangan |
|---|---|---|---|---|---|
| a | Review pengajuan mitra: daftar, filter status, detail, dokumen, setujui/minta revisi/tolak | SEBAGIAN | `GET /api/admin/partnership-applications`, `PATCH /api/admin/partnership-applications/[id]`, `POST /api/admin/partnership-applications` | `src/components/admin/AdminIntakeReview.tsx`, `src/components/admin/PartnershipReviewList.tsx` (legacy/tidak dipakai), `app/api/admin/partnership-applications/route.ts`, `app/api/admin/partnership-applications/[id]/route.ts` | Sudah ada daftar, detail dasar, dokumen signed URL, review status, catatan revisi/tolak, audit log. Belum ada filter status granular sesuai status DB, pagination, dialog konfirmasi aksi, detail modal lengkap, dan state loading/kosong/error komponen UI standar. |
| b | Pembuatan akun mitra setelah disetujui, undangan/set password, pengiriman email, log | SEBAGIAN | `PATCH /api/admin/partnership-applications/[id]`, `POST /api/admin/partners/[id]/account`, `GET/POST /api/admin/email-followups` | `app/api/admin/partnership-applications/[id]/route.ts`, `app/api/admin/partners/[id]/account/route.ts`, `lib/email/gmail.ts`, `app/api/admin/email-followups/route.ts` | Sudah ada pembuatan akun Supabase Auth, `must_change_password`, upsert profil/organisasi, idempoten approval. Belum ada pengiriman kredensial/undangan otomatis saat approval, adapter dev fallback (console) saat Gmail tidak dikonfigurasi, dan pencatatan otomatis ke `follow_up_logs`. Password sementara saat ini deterministik (nama+tanggal). |
| c | Pengelolaan program oleh admin: review proposal, publish/unpublish, edit | SEBAGIAN | `PATCH /api/admin/programs/[id]`, `GET/PATCH /api/admin/programs/[id]/reports` | `src/components/admin/ProgramProposalReviewList.tsx`, `app/api/admin/programs/[id]/route.ts` | Sudah ada review proposal, publish/close/archive, finalisasi execution via RPC, audit log. Belum ada edit detail program oleh admin (judul, deskripsi, jadwal, kuota, dll) melalui endpoint/UI khusus. |
| d | Portal mitra: status pengajuan, profil organisasi, pengajuan program | SUDAH ADA | `PATCH /api/partner/organization`, `GET/POST/DELETE /api/partner/organization/documents`, `GET/POST/PATCH /api/partner/programs`, `PATCH /api/partner/programs/[id]` | `src/components/partner/PartnerDashboard.tsx`, `src/components/partner/PartnerOrganizationForm.tsx`, `src/components/partner/CreateProposalModal.tsx`, `src/components/partner/PartnerProgramsList.tsx` | Dashboard menampilkan status kemitraan, form organisasi mendukung revisi, upload dokumen privat, dan pengajuan/kelola program tersedia. |
| e | Banner carousel promosi (saat ini statis) | BELUM | Tidak ada | `src/data/banners.ts`, `src/components/public/BannerCarousel.tsx` | Banner masih data statis TypeScript. Belum ada tabel DB, migration, API CRUD admin, upload media banner, dan UI admin. |
| f | Pengelolaan role pengguna dan log aktivitas | SEBAGIAN | `GET /api/admin/workspace`, `PATCH /api/admin/notifications`, `PATCH /api/admin/users/[id]/role` | `src/components/admin/AdminUsersActivity.tsx`, `src/components/admin/AuditTrailView.tsx`, `lib/audit/log.ts`, `supabase/migrations/*audit*` | Audit log dan tampilan aktivitas sudah ada. Endpoint perubahan role memiliki guard dan audit log; detail audit kini menyensor email dan nomor telepon. |
| g | Penyimpanan file (bucket, tipe, ukuran, akses) | SUDAH ADA | `POST /api/partner/organization/documents`, `POST /api/partner/program-media` | `supabase/migrations/20261016000001_public_intake.sql`, `supabase/migrations/20261019000001_program_execution_reports.sql`, `supabase/migrations/20261019000002_partner_program_media.sql`, `lib/file-signature.mjs`, `proxy.ts` | Bucket privat `partner-documents` (PDF/JPG/PNG, 10MB), `program-reports` privat (PDF/JPG/PNG, 10MB), `program-media` publik (JPEG/PNG/WebP, 2MB). Validasi MIME, magic bytes, dan trailer ada di server. Proxy kini menolak dokumen di atas 10MB, media di atas 2MB, dan POST lain di atas 1MB. |

## Celah Keamanan / Risiko yang Terlihat

1. **Password sementara deterministik (High)** - Sudah diperbaiki. Approval tidak lagi membuat password dari metadata organisasi; akun memakai undangan atau tautan recovery Supabase.
2. **Kredensial tidak dikirim otomatis (High)** - Sudah diperbaiki. Tautan undangan/recovery dikirim lewat Supabase Admin API, dan kata sandi tidak dikembalikan di JSON, email, UI, atau log.
3. **N+1 signed URL saat list pengajuan (Medium)** - Sudah diperbaiki. List tidak membuat signed URL; tautan dibuat on-demand lewat route unduh per dokumen atau laporan.
4. **Notifikasi mark-read tanpa cek kepemilikan (Medium)** - `PATCH /api/admin/notifications` mengubah `read=true` berdasarkan ID saja, tidak memfilter `recipient_user_id`. Admin dapat menandai notifikasi milik user lain jika mengetahui ID.
5. **Komponen legacy tidak terpakai (Low)** - `src/components/admin/PartnershipReviewList.tsx` tidak dirujuk WorkspaceApp; berisiko drift. Tidak dihapus di 4a kecuali dibutuhkan, untuk menghindari perubahan luas.
6. **Data pribadi di respons list (Medium)** - List pengajuan menyertakan PIC email/phone; ini sesuai untuk admin, tetapi UI harus memastikan tidak menaruhnya di URL/query string dan endpoint tetap `requirePsaAdmin`.

## Catatan Penyimpanan File

- `partner-documents`: private, 10MB, `application/pdf,image/jpeg,image/png`. RLS read untuk admin PSA; partner akses via server routes.
- `program-reports`: private, 10MB, `application/pdf,image/jpeg,image/png`.
- `program-media`: public, 2MB, `image/jpeg,image/png,image/webp`.
- Server route memvalidasi ukuran, MIME allowlist, magic bytes, dan trailer berkas (`lib/file-signature.mjs`).
- Proxy membatasi `Content-Length` POST: 10MB untuk dokumen dan laporan, 2MB untuk media program dan banner, 1MB untuk endpoint lain. Batas server sudah diselaraskan dengan batas proxy.

## Keputusan Bagian 4a

- Tidak ada perubahan skema DB yang diperlukan untuk 4a; gunakan tabel existing `partnership_applications`, `partnership_application_documents`, `partner_documents`, `partner_organizations`, `users`, `audit_logs`, `follow_up_logs`.
- Tidak menjalankan `db push` / migration.
- Perubahan difokuskan pada hardening approval flow, signed URL on-demand, dan UI admin review pengajuan.

## Perbaikan Keamanan Sesi Ini

- Header keamanan dan CSP diterapkan melalui `next.config.js` dan `proxy.ts`.
- Respons diberi header anti-cache; cookie Supabase memakai `Secure` di produksi dan `SameSite=Lax`.
- redirect pengembalian auth hanya menerima jalur internal relatif.
- Halaman `not-found`, `error`, `global-error`, dan `robots` tidak menampilkan pesan error mentah.
- State klien tidak lagi menyediakan peralihan identitas publik; profil berasal dari `/api/auth/profile`.
- Detail audit log disensor di endpoint workspace dan audit log; perubahan role tidak menuliskan email mentah.
- Field kritis profil mitra memerlukan persetujuan admin.
- Migrasi DB terkait `super_admin` belum dijalankan dan masih perlu diterapkan manual.
