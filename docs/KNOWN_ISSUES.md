# Known Issues (Sesi 4c)

Catatan bug/celah non-kritis di luar cakupan Sesi 4c. Jangan diperbaiki di sesi ini kecuali diminta eksplisit.

## Format
- **Lokasi**: file/path
- **Dampak**: apa risikonya
- **Usulan**: arah perbaikan

## Temuan

### 4c-1 - Portal Mitra
- **Lokasi**: `app/api/partner/programs/route.ts` (POST/PATCH lama), `src/components/partner/CreateProposalModal.tsx`
  - **Dampak**: Validasi proposal sebelumnya longgar/inkonsisten (format tanggal, batas panjang field, kuota negatif, ownership detail GET tidak ada). Diperbaiki dalam cakupan 4c-1.
  - **Usulan**: Pertahankan helper validasi terpusat dan tes kepemilikan.
- **Lokasi**: `app/api/partner/program-media/route.ts`
  - **Dampak**: Batas upload sebelumnya 5MB, melebihi syarat 4c-1 (2MB). Diperbaiki dalam cakupan 4c-1.
  - **Usulan**: Pertahankan validasi MIME + signature + size di server.
- **Lokasi**: `app/api/partner/organization/route.ts`
  - **Dampak**: Perubahan nama organisasi/dokumen hukum perlu alur persetujuan admin sesuai 4c-1; endpoint lama mengizinkan update langsung. Perlu penanganan hati-hati agar tidak merusak alur existing.
  - **Usulan**: Pisahkan field non-kritis (langsung simpan) dan kritis (ajukan perubahan/pending approval) dengan audit log.
- **Lokasi**: `src/context/AppContext.tsx` / state partner
  - **Dampak**: Beberapa data partner bergantung pada state client; otorisasi tetap harus server-side. Risiko data stale setelah edit.
  - **Usulan**: Refresh data dari API setelah mutasi penting dan tampilkan status sinkronisasi.
- **Lokasi**: `docs/KNOWN_ISSUES.md`
  - **Dampak**: File ini baru dibuat saat 4c-1; temuan non-kritis lain mungkin belum semua tercatat.
  - **Usulan**: Tambahkan temuan baru saat ditemukan selama 4c-2/4c-3.

### 4c-3 - Role `super_admin`
- **Lokasi**: `proxy.ts:35-41`
  - **Dampak**: Gate `/admin/*` hanya `['admin']` dan `/hub` belum memasukkan `super_admin`; akun super_admin dapat diarahkan ke `/403` meski RLS dan server guard sudah diperbaiki. Belum diubah tanpa persetujuan.
  - **Usulan**: Tambahkan `super_admin` ke `requiredRoles` untuk `/admin/*` dan `/hub` setelah disetujui.
- **Lokasi**: `supabase/migrations/20261016000002_auth_user_profile_trigger.sql:30-31`, `:103-104`, `:126-127`
  - **Dampak**: Trigger lama hanya mem-whitelist `psa_role` sampai `admin`; akan tetap demikian bila `20261127000100_add_super_admin_role.sql` belum diterapkan.
  - **Usulan**: Terapkan `20261127000100_add_super_admin_role.sql` dan `20261128000000_allow_super_admin_in_psa_admin_rls.sql` secara manual, lalu refresh/re-login akun super_admin agar JWT memuat `psa_role = super_admin`.
