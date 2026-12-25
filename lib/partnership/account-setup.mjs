// Selesai berarti mitra sudah membuat kata sandinya sendiri. Login pertama tidak dipakai sebagai tanda,
// karena membuka tautan undangan saja sudah dihitung login oleh Supabase.
export function hasFinishedAccountSetup(user) {
  return user?.app_metadata?.psa_role === 'partner' && user.app_metadata.must_change_password === false;
}
