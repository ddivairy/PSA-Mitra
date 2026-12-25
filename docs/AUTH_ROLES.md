# Audit Autentikasi, Role, dan Kesenjangan Fitur

Tanggal: 2026-11-21
Sumber: `docs/AUDIT.md`, `PRD – PSA Partnership Platform.md`, dan kode di repository.

## 1. Sistem login yang berjalan

| Aspek | Temuan |
| --- | --- |
| Metode login | POST `/api/auth/login` memakai `signInWithPassword` di server. Browser tidak memanggil Supabase Auth langsung untuk login. |
| Lokasi | `src/components/public/AuthModal.tsx:75` mengirim kredensial ke route server, lalu `:84` memuat profil dari `/api/auth/profile`. |
| Google OAuth | Tidak ada untuk login. OAuth Google hanya dipakai Gmail API sebagai pengirim email (`lib/email/gmail.ts:6,29`). Google Fonts di `app/layout.tsx:18-22`. |
| Registrasi | Bukan `supabase.auth.signUp`. Form publik POST ke `/api/public/volunteer-registrations` dan `/api/public/partnership-applications` (`src/components/public/PublicRegistrationPages.tsx:55,101`). Akun Auth dibuat admin lewat service role. |
| Password recovery | `AuthModal.tsx:140` POST ke `/api/auth/reset-request`; route server memanggil `resetPasswordForEmail` dengan redirect `/auth/callback?next=/?auth=recovery`. Callback hanya `exchangeCodeForSession` (`app/auth/callback/route.ts:5-20`), bukan callback OAuth login. |
| Ganti password akun | Mode `force_password` di `AuthModal.tsx:112` ke POST `/api/auth/change-password-complete`, yang memakai pemeriksaan role mitra lewat helper (`app/api/auth/change-password-complete/route.ts:11`). |
| Logout | `supabase.auth.signOut()` di `src/context/AppContext.tsx:247-252`. |
| Session refresh dan gate awal | `proxy.ts:20-51` membuat server client, memanggil `auth.getUser()` untuk menyegarkan cookie, lalu memakai `app_metadata.psa_role` untuk gate `/admin/*`, `/mitra/*`, dan `/hub`. |

## 2. Role di tabel `users`

- Definisi bawaan: `role text not null check (role in ('public', 'volunteer', 'partner', 'admin'))` di `supabase/migrations/20261015000000_initial_schema.sql:13`.
- Trigger `sync_auth_user_profile()` mengambil `psa_role` hanya dari `raw_app_meta_data` dan membatasi nilai yang sama (`20261016000002_auth_user_profile_trigger.sql:29-33`), default `public` di `:51`.
- Admin diverifikasi ganda: `users.role = 'admin'` dan `app_metadata.psa_role = 'admin'` (`lib/supabase/server-admin.ts:3-14`, `app/api/auth/profile/route.ts:28-37`).
- Mitra diverifikasi di `lib/supabase/server-partner.ts:3-20` dan `app/api/auth/profile/route.ts:39-43`: role `partner`, `psa_role = partner`, dan organisasi berstatus `approved`, `revision_required`, `submitted`, atau `under_review`.
- RLS memakai fungsi `current_user_is_psa_admin()` yang mensyaratkan `u.role = 'admin'` dan JWT `psa_role = 'admin'` (`20261016000000_email_followup_logs.sql:30-44`). Fungsi ini tidak memberi hak kepada role lain dan tidak diubah.
- Tipe TypeScript diperluas menjadi `UserRole = 'public' | 'volunteer' | 'partner' | 'admin' | 'staf_internal' | 'magang'` di `src/types/index.ts:1`. `lib/supabase/database.types.ts` masih bertipe `string` untuk kolom role.

## 3. Bagaimana `proxy.ts` melindungi route

- `proxy.ts:5-10` meredirect `/relawan` atau `/relawan/...` ke `/?portal=disabled` bila `PORTAL_VOLUNTEER_ENABLED !== 'true'`.
- `proxy.ts:20-51` menyegarkan cookie Supabase, lalu melakukan pengecekan optimis terhadap JWT `psa_role` untuk `/admin/*`, `/mitra/*`, dan `/hub`. Role yang tidak cocok diarahkan ke `/403`. Gate ini bukan satu-satunya otorisasi.
- `proxy.ts:54-58` memakai matcher untuk semua request kecuali aset statis dan gambar.
- Perlindungan utama tetap berada di server:
  - Guard server: `requirePsaAdmin()` (`lib/supabase/server-admin.ts`) dan `requirePartnerSession()` (`lib/supabase/server-partner.ts`), keduanya wrapper dari `lib/auth/require-role.ts`.
  - Guard client di `app/(publik)/page.tsx:104-142`: fetch `/api/auth/profile`, cocokkan path dengan role, lalu redirect ke `/` dan buka modal login bila tidak cocok.
  - RLS dan service role untuk data, dengan endpoint publik sengaja tanpa sesi.

## 4. `refreshAdminWorkspace` dan halaman admin/mitra

- `refreshAdminWorkspace` didefinisikan di `src/context/AppContext.tsx:95-121`. Fungsi ini fetch `/api/admin/workspace`, lalu menimpa state `users`, `partners`, `programs`, `applications`, `auditLogs`, dan `notifications`.
- Dipanggil otomatis saat `role === 'admin'` (`:157-159`) dan setelah beberapa mutasi (`:628,638,649,683`).
- Komponen admin memanggilnya setelah aksi intake (`src/components/admin/AdminIntakeReview.tsx:174,195,213,232`) dan review laporan/program (`ProgramProposalReviewList.tsx:282`).
- Endpoint `/api/admin/workspace` memakai `requirePsaAdmin()` dan mengembalikan data dari tabel `users`, `partner_organizations`, `programs`, `volunteer_applications`, `audit_logs`, dan `notifications` (`app/api/admin/workspace/route.ts:5-31`).
- Tidak ada file `app/admin/**`, `app/mitra/**`, atau `app/relawan/**`. Semua URL tersebut dirender oleh catch-all `app/(publik)/[...slug]/page.tsx:1-3` yang mengekspor `app/(publik)/page.tsx`. Navigasi memakai `history.pushState` dan pemetaan path di `app/(publik)/page.tsx:56-73`.
- `src/App.tsx` adalah salinan lama dan tidak diimpor route mana pun. Entry aktif adalah `app/(publik)/page.tsx` melalui `app/layout.tsx:26`.
- Tampilan publik dipindahkan ke route group `(publik)` tanpa mengubah URL dan tanpa mengubah isi komponen.

## 5. Tabel status pengajuan mitra dan program

| Objek | Tabel dan kolom | Sumber |
| --- | --- | --- |
| Pengajuan kemitraan | `partnership_applications.status` (`submitted`, `under_review`, `revision_required`, `approved`, `rejected`), `review_notes`, `reviewed_by`, `reviewed_at`, `account_status` | `20261016000001_public_intake.sql:1-27` |
| Organisasi mitra | `partner_organizations.status` (`draft`, `submitted`, `under_review`, `revision_required`, `approved`, `rejected`, `withdrawn`), `history` | `20261015000000_initial_schema.sql:39-64` |
| Dokumen mitra | `partner_documents.verification_status` (`pending`, `verified`, `revision_required`) | `20261015000000_initial_schema.sql:72-80` |
| Proposal program | `programs.proposal_status` (`draft`, `submitted`, `under_review`, `revision_required`, `approved`, `rejected`) | `20261015000000_initial_schema.sql:83-111` |
| Publikasi program | `programs.published_status` (`draft`, `published`, `closed`, `archived`) | `20261015000000_initial_schema.sql:107` |
| Pelaksanaan program | `programs.execution_status`, `program_status_history.status`, `program_reports.status` | `20261019000001_program_execution_reports.sql:1-31` |
| Aplikasi relawan | `volunteer_applications.status` (`submitted`, `under_review`, `accepted`, `waitlisted`, `rejected`, `withdrawn`) dan kolom rekomendasi mitra | `20261015000000_initial_schema.sql:114-132`, `20261019000000_public_program_applications.sql:2-7` |
| Registrasi relawan | `volunteer_registrations.status` (`submitted`, `under_review`, `selected`, `rejected`, `revision_required`) | `20261016000001_public_intake.sql:39-52` |

Semua status memakai `text` dan `CHECK`, bukan tipe enum PostgreSQL. Transisi divalidasi di kode route handler dan RPC.

## 6. SUDAH ADA versus BELUM ADA

| Kebutuhan | SUDAH ADA | BELUM ADA |
| --- | --- | --- |
| Admin panel | 8 view admin di `app/(publik)/page.tsx:389-415`, 10 komponen di `src/components/admin/`, API admin, guard `requirePsaAdmin()`, UI audit di `AdminUsersActivity.tsx:206-256`. | Manajemen role per akun (`docs/admin.md:118`). Endpoint audit khusus. |
| Portal mitra | 6 rute di `app/(publik)/page.tsx:59-62`, komponen di `src/components/partner/`, API mitra, guard `requirePartnerSession()` + isolasi organisasi. | Tidak ada untuk fondasi ini. |
| Hub dan akses internal | `/hub`, `src/modules/registry.ts`, `getAccessibleModules(role)`, halaman `/403`, dan gate JWT di `proxy.ts`. | UI manajemen role dan penambahan modul baru lewat panel admin. |
| Banner carousel | Hero statis dan banner status, misalnya `src/components/public/PublicLanding.tsx:112-129` dan `src/components/partner/PartnerDashboard.tsx:92-119`. Rencana bucket di `pland.md:89`. | Komponen carousel, tabel/API banner, kontrol admin. Tidak dibuat pada tahap ini karena tampilan publik tidak boleh diubah. |
| Audit log | Tabel `audit_logs` (`20261015000000_initial_schema.sql:135-144`), helper `lib/audit/log.ts`, INSERT manual yang sudah dialihkan ke helper, `actor_id` lewat migration baru, dan tampilan admin. | Pencatatan transaksional yang seragam dan endpoint audit khusus. |

## 7. Catatan untuk fondasi ini

- Role baru `staf_internal` dan `magang` ditambahkan lewat `supabase/migrations/20261121000100_add_internal_roles.sql`. Migration lama tidak diubah.
- Helper murni `lib/auth/role-policy.mjs` dipakai ulang oleh proxy, wrapper server, dan tes. `lib/auth/require-role.ts` menjadi resolver server yang memakai service role.
- Guard lama `requirePsaAdmin()` dan `requirePartnerSession()` menjadi wrapper agar status serta pesan error lama tetap dipertahankan.
- `Presensi Magang` adalah aplikasi eksternal di URL dari `NEXT_PUBLIC_PRESENSI_URL`. Tidak ada rute `/magang` di repository ini dan tidak ada perubahan pada auth atau database aplikasi tersebut.
- Kartu modul eksternal di `/hub` dibuka di tab baru dan disembunyikan bila env belum diisi.
- Audit log memakai tabel yang sudah ada. `supabase/migrations/20261121000200_audit_log_actor.sql` hanya menambahkan `actor_id`, index, dan backfill dari `users`.
- Eksekusi tidak menjalankan `supabase db push`. Migration disiapkan untuk diterapkan oleh pemilik repository.
- Penyetelan kata sandi pertama dari tautan undangan/recovery mitra memakai `POST /api/auth/complete-recovery` agar `app_metadata.must_change_password` ikut dibersihkan lewat service role, sehingga login berikutnya tidak memaksa ganti sandi ulang.
