/**
 * Mengunduh baris data sebagai berkas CSV yang dapat dibuka di Excel.
 * Sel yang diawali = + - @ diberi awalan ' agar tidak dibaca sebagai rumus (CSV injection).
 */
function selAman(nilai: string | number | null | undefined) {
  let t = String(nilai ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return /[",\n\r;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function unduhCsv(namaBerkas: string, baris: (string | number | null | undefined)[][]) {
  const isi = baris.map((b) => b.map(selAman).join(";")).join("\r\n");
  // BOM + pemisah titik koma: terbuka rapi di Excel berbahasa Indonesia.
  const blob = new Blob(["\uFEFF", "sep=;\r\n", isi], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaBerkas;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
