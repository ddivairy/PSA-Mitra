// Menomori ulang seluruh daftar, supaya banner dengan angka urutan yang sama tetap bisa digeser.
// `rows` harus sudah berurutan seperti yang tampil. Hasilnya hanya baris yang angkanya berubah.
export function moveBanner(rows, id, direction) {
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return null;
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return [];
  const next = [...rows];
  [next[index], next[target]] = [next[target], next[index]];
  return next
    .map((row, position) => ({ id: row.id, sort_order: position, previous: row.sort_order }))
    .filter((row) => row.sort_order !== row.previous)
    .map(({ id: rowId, sort_order }) => ({ id: rowId, sort_order }));
}
