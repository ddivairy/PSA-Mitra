# Dev Cleanup

Skrip ini menghapus data dummy dan data uji dari project Supabase yang dipakai bersama mitra. Jalankan hanya pada project percobaan yang memang akan dibersihkan.

## Peringatan

- Buat backup database dan storage sebelum menjalankan apa pun.
- Jangan jalankan `reset-data.sql` pada database produksi yang sudah berisi data mitra sungguhan.
- `reset-data.sql` menghapus semua akun Auth kecuali satu akun admin. Sesi login akun lain akan berhenti berlaku.
- Jangan commit `.env.local`, email asli, atau berkas SQL yang sudah diisi email asli.
- Jangan menjalankan `supabase db push` untuk skrip ini.
- Jangan menjalankan skrip storage sebelum tabel dan akun admin selesai diverifikasi.

## Urutan menjalankan

1. Backup database dan bucket storage.
2. Buka `scripts/dev-cleanup/reset-data.sql` sebagai referensi, lalu salin seluruh isinya ke Supabase SQL Editor.
3. Di SQL Editor, isi `kept_email` dengan email admin yang dipertahankan dan biarkan `confirm_text` tetap `HAPUS-DATA-DEV`.
4. Jalankan seluruh isi SQL Editor dalam satu kali eksekusi. Jangan menyimpan atau meng-commit berkas yang sudah diisi email asli.
5. Periksa hasil query: jumlah baris sesudah untuk tabel data harus 0, `public.users` harus 1, `auth.users` harus 1, dan baris `public.users` yang tersisa hanya menampilkan email dan role.
6. Jalankan dry-run storage.
7. Hapus berkas storage hanya setelah dry-run menunjukkan bucket dan jumlah berkas yang benar.
8. Verifikasi aplikasi dan bucket seperti pada bagian verifikasi.

## reset-data.sql

Skrip ini memakai tabel TEMP dengan `on commit drop` dan satu transaksi. Tidak ada tabel permanen yang dibuat di schema `public`.

Isi `kept_email` dan `confirm_text` di bagian paling atas:

```sql
insert into dev_cleanup_config (kept_email, confirm_text)
values ('', '');
```

`confirm_text` harus persis `HAPUS-DATA-DEV`. Jika tidak, email tidak ditemukan tepat satu kali di `auth.users` atau `public.users`, atau `kept_email` kosong, transaksi dibatalkan.

Data yang dihapus:

- Semua tabel data `public` sesuai urutan foreign key.
- Semua akun `auth.users` dan `public.users` selain `kept_email`.
- `org_id` akun admin diubah menjadi `NULL` sebelum organisasi dihapus.

Yang dipertahankan:

- Satu baris `public.users` dan satu akun `auth.users` untuk `kept_email`.
- Role akun admin.
- Schema, migrasi, extension, function, trigger, RLS policy, GRANT, dan bucket storage.

## clear-storage.mjs

Jalankan dari root project dengan Node yang mendukung `--env-file`:

```powershell
node --env-file=.env.local scripts/dev-cleanup/clear-storage.mjs
```

Perintah di atas adalah dry-run. Skrip hanya menampilkan host project, bucket yang disetujui, jumlah berkas per bucket, dan bucket lain yang ditemukan. Tidak ada berkas yang dihapus.

Untuk menghapus berkas:

```powershell
node --env-file=.env.local scripts/dev-cleanup/clear-storage.mjs --yes
```

Saat diminta, ketik ulang host project persis seperti yang ditampilkan. Jika tidak cocok, skrip berhenti tanpa mengubah apa pun.

Bucket yang diproses:

- `partner-documents`
- `program-reports`
- `program-media`
- `banners`

Skrip membaca semua berkas secara rekursif, termasuk subfolder, dengan pagination. Berkas dihapus per batch, lalu jumlah sisa berkas per bucket ditampilkan. Bucket lain yang ada di project hanya dilaporkan dan tidak disentuh. Bucket tidak dihapus. Skrip tidak mencetak service role key atau path berkas.

## Verifikasi sesudahnya

- Pastikan output `reset-data.sql` menunjukkan tabel data bernilai 0, `public.users` bernilai 1, dan `auth.users` bernilai 1.
- Pastikan baris `public.users` yang tersisa hanya memuat email dan role admin yang benar.
- Login sebagai admin dan pastikan role tetap sama serta `org_id` bernilai `NULL`.
- Jalankan dry-run storage lagi dan pastikan keempat bucket melaporkan 0 berkas.
- Pastikan keempat bucket masih ada di dashboard Supabase.
- Buka halaman publik aplikasi dan pastikan data dummy tidak tampil.
- Hindari mengirim pengajuan atau pendaftaran uji setelah pembersihan. Jika perlu uji form, bersihkan ulang sebelum pilot mitra sungguhan.
- Periksa `git status` dan pastikan tidak ada `.env.local`, email asli, atau berkas SQL terisi yang ikut ter-stage.
