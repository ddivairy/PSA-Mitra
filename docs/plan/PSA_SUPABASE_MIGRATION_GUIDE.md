# Panduan migrasi Supabase PSA

Status saat ini: migrasi baru sudah ada di repo, tetapi status migrasi cloud belum diperiksa dan tidak ada migrasi yang dijalankan dari lingkungan kerja ini.

## Peringatan data awal

`supabase/seed.sql` berisi akun, organisasi, program, dan relawan statis untuk pengembangan. File ini dimuat oleh `supabase db reset` dan tidak termasuk urutan migration. Jangan jalankan file seed tersebut pada database existing atau production yang tidak menghendaki fixture itu.

Dua file seed lama, `20261015000001_seed_initial_data.sql` dan `20261120000000_seed_dummy_catalog.sql`, sudah dihapus dari `supabase/migrations/` dan tidak boleh dipakai lagi sebagai migration produksi.

Jangan menjalankan ulang baseline secara membabi buta pada project yang telah memiliki tabel atau data. Periksa histori migrasi dan lakukan backup sebelum mengubah skema.

## Urutan skema

Pada database kosong yang memang disiapkan untuk PSA, jalankan melalui Supabase CLI atau SQL Editor sesuai urutan:

1. `20261015000000_initial_schema.sql`
2. `20261016000000_email_followup_logs.sql`
3. `20261016000001_public_intake.sql`
4. `20261016000002_auth_user_profile_trigger.sql`
5. `20261019000000_public_program_applications.sql`
6. `20261019000001_program_execution_reports.sql`
7. `20261019000002_partner_program_media.sql`
8. `20261121000000_grant_service_role_views.sql`
9. `20261121000100_add_internal_roles.sql`
10. `20261121000200_audit_log_actor.sql`
11. `20261127000000_banners.sql`
12. `20261127000100_add_super_admin_role.sql`
13. `20261128000000_allow_super_admin_in_psa_admin_rls.sql`
14. `20261128000100_grant_service_role_public_schema.sql`
15. `20261130000000_harden_public_directory_and_baseline_policies.sql`
16. `20261201000000_add_partnership_legal_consent.sql`

`supabase/seed.sql` tidak termasuk urutan ini. Gunakan hanya untuk development lokal yang menghendaki data contoh.

Untuk project existing, cocokkan dahulu setiap perubahan dengan histori migrasi di project tersebut. Jalankan hanya migrasi yang belum diterapkan dan pastikan baseline telah sesuai; jangan mengulang file awal sekadar karena tidak ada CLI history lokal.

## Backup, penerapan, dan verifikasi

1. Pastikan Supabase project ref pada dashboard cocok dengan environment deployment yang sedang dituju.
2. Buat backup database atau pastikan Point-in-Time Recovery tersedia. Uji perubahan lebih dahulu pada staging yang memiliki skema representatif.
3. Terapkan file yang belum berjalan satu per satu, lalu periksa hasil setiap file sebelum melanjutkan.
4. Verifikasi objek kunci:

```sql
select to_regclass('public.volunteer_applications') as applications,
       to_regclass('public.program_status_history') as program_history,
       to_regclass('public.program_reports') as program_reports;

select proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and proname in (
    'submit_public_program_application',
    'resubmit_partner_application',
    'update_partner_program_execution',
    'register_program_report',
    'finalize_program_execution',
    'is_public_program'
  )
order by proname;

select id, name, public
from storage.buckets
where id in ('partner-documents', 'program-reports', 'program-media')
order by id;

select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and table_name in ('published_program_directory', 'public_program_status_history')
     and column_name in ('pic_name', 'pic_contact', 'execution_status', 'public_announcement')
order by table_name, column_name;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'partnership_applications'
  and column_name in ('privacy_consent_at', 'legal_version')
order by column_name;
```

5. Pastikan bucket dokumen (`partner-documents`, `program-reports`) tetap private, bucket `program-media` public hanya untuk gambar sampul, dan cek policy RLS untuk role admin/mitra/publik.
6. Jalankan uji akses dengan akun Admin, Mitra A, Mitra B, serta sesi tanpa login. Pastikan Mitra A tidak bisa membaca/mengubah record Mitra B.

## Checklist produksi

- Gunakan project ref dan backup yang sesuai dengan environment deployment.
- Jalankan hanya file di `supabase/migrations/`. Lewati `supabase/seed.sql`.
- Jangan jalankan `20261015000001_seed_initial_data.sql` atau `20261120000000_seed_dummy_catalog.sql` karena keduanya bukan lagi migration dan berisi data contoh.
- Pastikan `20261130000000_harden_public_directory_and_baseline_policies.sql` sudah diterapkan sebelum view publik dianggap aman.
- Pastikan `20261201000000_add_partnership_legal_consent.sql` sudah diterapkan sebelum form publik menerima persetujuan hukum. Kolom baru nullable untuk pengajuan lama.
- Verifikasi `published_program_directory` tidak memiliki `pic_name` atau `pic_contact`, dan `public_program_status_history` tersedia untuk katalog publik.
- Verifikasi tidak ada policy `"Enable access for ..."` yang tersisa pada tabel publik dan `current_user_is_psa_admin()` tidak dapat dieksekusi oleh `anon`.
- Jangan menghapus data produksi. Pemulihan memakai backup atau forward-only migration yang ditinjau terhadap skema aktual.

## Rollback dan pemulihan

Perubahan ini menambah kolom, tabel, RPC, bucket, dan mengganti definisi public directory view. Jangan menghapus kolom, tabel, bucket, atau storage object secara manual sebagai rollback karena dapat menghilangkan data. Jika migrasi gagal, hentikan penerapan file berikutnya, simpan error, dan gunakan backup atau perbaikan forward-only yang ditinjau terhadap skema aktual. Pemulihan Point-in-Time dapat mengembalikan database ke waktu sebelum perubahan, tetapi harus dikoordinasikan dengan dampak data baru setelah waktu backup.

## Konfigurasi aplikasi

- Simpan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` sesuai environment.
- `SUPABASE_SERVICE_ROLE_KEY` hanya tersedia di server runtime; jangan menaruhnya di variabel `NEXT_PUBLIC_*`.
- Email Gmail memerlukan `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, dan `GMAIL_FROM` di server. Tanpa variabel ini, pengiriman yang dipicu admin tercatat gagal; aplikasi tidak mengklaim email terkirim.
- Portal relawan nonaktif kecuali `NEXT_PUBLIC_PORTAL_VOLUNTEER_ENABLED=true`; mengubah flag ini tidak membuka portal mitra.
- Set `NEXT_PUBLIC_NOINDEX=true` untuk staging atau preview agar `robots` menolak semua crawler, lalu set `false` untuk rilis penuh.
