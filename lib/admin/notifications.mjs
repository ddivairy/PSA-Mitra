export function parseNotificationIds(input) {
  const ids = Array.isArray(input?.ids)
    ? input.ids.filter((id) => typeof id === 'string' && id.length > 0 && id.length < 100)
    : [];
  if (!ids.length || ids.length > 200) {
    return { ok: false, error: 'Daftar notifikasi tidak valid.' };
  }
  return { ok: true, ids };
}
