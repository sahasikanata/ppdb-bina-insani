/**
 * Templat pesan WhatsApp. Murni (tanpa efek samping) agar dipakai di server (kirim otomatis)
 * dan di browser (pratinjau serta tombol "Buka di WhatsApp"). Isi pesan selalu disusun dari
 * data di database, bukan dari ketikan bebas, supaya nomor pengirim tidak bisa disalahgunakan.
 */
export type JenisNotifikasi =
  "terverifikasi" | "perlu_perbaikan" | "diterima" | "lunas" | "bukti_ditolak";

export const labelJenis: Record<JenisNotifikasi, string> = {
  terverifikasi: "Terverifikasi",
  perlu_perbaikan: "Perlu perbaikan",
  diterima: "Lolos, lanjut daftar ulang",
  lunas: "Pembayaran diterima",
  bukti_ditolak: "Bukti transfer ditolak",
};

export type DataPesan = {
  nama: string;
  nomorPendaftaran?: string | null;
  catatan?: string | null;
  jumlah?: number | null;
  /** Alamat situs tanpa garis miring akhir, mis. https://ppdb.contoh.sch.id */
  situs?: string | null;
};

function rupiah(n: number) {
  return (
    "Rp" +
    Math.round(n)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}
function ringkas(teks: string, maks = 700) {
  const t = teks.trim().replace(/\n{3,}/g, "\n\n");
  return t.length > maks ? t.slice(0, maks - 1).trimEnd() + "…" : t;
}

export function buatPesan(jenis: JenisNotifikasi, d: DataPesan): string {
  const nama = d.nama.trim() || "Calon santri";
  const nomor = d.nomorPendaftaran ? ` (No. ${d.nomorPendaftaran})` : "";
  const situs = d.situs ? d.situs.replace(/\/+$/, "") : null;
  const tautan = (path: string) => (situs ? `\n\nBuka: ${situs}${path}` : "");
  const tutup = "\n\nTerima kasih.\n— Panitia PPDB Pondok Pesantren Bina Insani";
  const salam = `Assalamu'alaikum ${nama}.\n\n`;

  switch (jenis) {
    case "terverifikasi":
      return (
        salam +
        `Data dan berkas pendaftaran Anda${nomor} sudah *terverifikasi*. Panitia akan menginformasikan tahap berikutnya melalui WhatsApp ini.` +
        tautan("/akun") +
        tutup
      );
    case "perlu_perbaikan":
      return (
        salam +
        `Pendaftaran Anda${nomor} *perlu diperbaiki*:\n\n${ringkas(d.catatan ?? "Silakan cek catatan panitia di akun Anda.")}\n\nMasuk ke akun, perbaiki, lalu ajukan kembali.` +
        tautan("/akun") +
        tutup
      );
    case "diterima":
      return (
        salam +
        `Selamat, Anda *lolos seleksi*${nomor}. Silakan buka halaman Daftar ulang di akun Anda untuk melihat rincian biaya dan rekening tujuan, lalu unggah bukti transfer.` +
        tautan("/akun/daftar-ulang") +
        tutup
      );
    case "lunas":
      return (
        salam +
        `Pembayaran daftar ulang Anda${d.jumlah ? ` sebesar ${rupiah(d.jumlah)}` : ""} sudah kami terima. Anda resmi *terdaftar ulang*. Panitia akan menghubungi Anda untuk informasi kedatangan.` +
        tutup
      );
    case "bukti_ditolak":
      return (
        salam +
        `Bukti transfer Anda belum dapat kami terima:\n\n${ringkas(d.catatan ?? "Silakan cek catatan panitia di akun Anda.")}\n\nMohon unggah bukti yang baru.` +
        tautan("/akun/daftar-ulang") +
        tutup
      );
  }
}
