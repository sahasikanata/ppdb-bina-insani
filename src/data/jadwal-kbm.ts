/**
 * Jadwal KBM (kegiatan belajar mengajar) santri. Disalin dari jadwal Semester II yang diberikan pengurus.
 * Ubah isi daftar di bawah untuk memperbarui halaman Profil.
 */
export type Kelompok = "putri" | "putra";

export type SesiKbm = {
  hari: string;
  waktu: string;
  /** Kelompok yang mengikuti sesi ini. */
  untuk: Kelompok[];
  /** Kosong bila tidak ada pengajar khusus (mis. Yasin dan Tahlil bersama). */
  guru: string;
  kbm: string;
};

export const judulJadwalKbm = "Jadwal KBM Semester II";

const semua: Kelompok[] = ["putri", "putra"];

export const jadwalKbm: SesiKbm[] = [
  { hari: "Senin", waktu: "18.15–19.00", untuk: semua, guru: "Petugas", kbm: "Dziba'" },

  {
    hari: "Selasa",
    waktu: "05.00–06.00",
    untuk: ["putri"],
    guru: "Bapak Hakim Junaidi",
    kbm: "Fiqih",
  },
  { hari: "Selasa", waktu: "18.15–19.00", untuk: semua, guru: "Mendikbas", kbm: "Kultum & Vocab" },

  {
    hari: "Rabu",
    waktu: "05.00–06.00",
    untuk: ["putri"],
    guru: "Indana Zulfa",
    kbm: "Tahfidz Al-Qur'an",
  },
  {
    hari: "Rabu",
    waktu: "05.00–06.00",
    untuk: ["putra"],
    guru: "Bapak Hakim Junaidi",
    kbm: "Fiqih",
  },
  {
    hari: "Rabu",
    waktu: "19.30–21.00",
    untuk: semua,
    guru: "Diana Titi Sundari",
    kbm: "B. Inggris",
  },

  {
    hari: "Kamis",
    waktu: "05.00–06.00",
    untuk: ["putri"],
    guru: "Ibu Mutiah",
    kbm: "Tahsin Al-Qur'an",
  },
  { hari: "Kamis", waktu: "18.00–19.00", untuk: semua, guru: "", kbm: "Yasin & Tahlil" },

  {
    hari: "Jumat",
    waktu: "05.00–06.00",
    untuk: ["putri"],
    guru: "Hasna Mutia Insani",
    kbm: "Bahasa Arab",
  },
  { hari: "Jumat", waktu: "18.15–19.00", untuk: semua, guru: "Mendikbas", kbm: "Kultum & Vocab" },
  {
    hari: "Jumat",
    waktu: "19.30–20.30",
    untuk: ["putra"],
    guru: "Tri Adi",
    kbm: "Tahfidz Al-Qur'an",
  },
];

export function labelUntuk(untuk: Kelompok[]) {
  if (untuk.length === 2) return "Putri dan putra";
  return untuk[0] === "putri" ? "Putri" : "Putra";
}

/** Mengelompokkan sesi per hari, mempertahankan urutan di atas. */
export function perHari(sesi: SesiKbm[] = jadwalKbm) {
  const peta = new Map<string, SesiKbm[]>();
  for (const s of sesi) peta.set(s.hari, [...(peta.get(s.hari) ?? []), s]);
  return [...peta.entries()].map(([hari, daftar]) => ({ hari, daftar }));
}
