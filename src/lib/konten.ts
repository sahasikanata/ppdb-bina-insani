import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { berita as beritaBawaan, biayaDaftarUlang as biayaBawaan, kontak as kontakBawaan } from "@/data/ppdb";
import { ambilBeritaSlug, ambilDaftarBerita, ambilKontenSitus } from "./konten.functions";
import { normalisasiNomorHp, tampilNomorHp } from "./pendaftaran-rules";

/* ---------- Kontak ---------- */
const petugasSchema = z.object({
  nama: z.string(),
  peran: z.string(),
  wa: z.string(),
  tampil: z.string(),
});
const kontakSchema = z.object({
  alamat: z.string(),
  email: z.string(),
  jamLayanan: z.string(),
  /** Nama pengguna Instagram tanpa @. Kosong berarti tidak ditampilkan; tidak ada berarti pakai bawaan. */
  instagram: z.string().optional(),
  panitia: z.array(petugasSchema),
});
export type Kontak = z.infer<typeof kontakSchema>;
export type Petugas = z.infer<typeof petugasSchema>;

export const INSTAGRAM_BAWAAN = "pp_binainsani";

/** Menerima "@nama", "nama", atau tautan Instagram; mengembalikan nama pengguna bersih, atau null bila tidak valid. */
export function bersihkanInstagram(input: string): string | null {
  const t = input
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(t) ? t : null;
}
export const tautanInstagram = (nama: string) => `https://www.instagram.com/${nama}/`;

/** Aturan untuk formulir panel: lebih ketat daripada saat membaca. */
export const kontakFormSchema = z.object({
  alamat: z.string().trim().min(5, "Isi alamat sekretariat.").max(300, "Alamat terlalu panjang."),
  email: z.string().trim().email("Alamat email tidak valid.").max(120),
  jamLayanan: z.string().trim().min(3, "Isi jam layanan.").max(120),
  instagram: z
    .string()
    .trim()
    .max(100)
    .refine((v) => v === "" || bersihkanInstagram(v) !== null, "Nama pengguna Instagram tidak valid. Contoh: @pp_binainsani"),
  panitia: z
    .array(
      z.object({
        nama: z.string().trim().min(2, "Isi nama petugas.").max(80),
        peran: z.string().trim().min(2, "Isi peran petugas.").max(80),
        nomor: z.string().trim().refine((v) => normalisasiNomorHp(v) !== null, "Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890"),
      }),
    )
    .min(1, "Tambahkan minimal satu nomor WhatsApp.")
    .max(6, "Maksimal 6 petugas."),
});

export function nomorUntukTampil(wa: string) {
  const lokal = tampilNomorHp(wa);
  return lokal.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

/* ---------- Biaya ---------- */
const biayaSchema = z.array(z.object({ item: z.string(), jumlah: z.number() }));
export type ItemBiaya = z.infer<typeof biayaSchema>[number];

export const biayaFormSchema = z
  .array(
    z.object({
      item: z.string().trim().min(2, "Isi nama komponen biaya.").max(120),
      jumlah: z.number({ invalid_type_error: "Isi jumlah dalam angka." }).int("Jumlah harus bilangan bulat.").min(0, "Jumlah tidak boleh negatif.").max(1_000_000_000),
    }),
  )
  .min(1, "Tambahkan minimal satu komponen biaya.")
  .max(20, "Maksimal 20 komponen.");

/* ---------- Konten tunggal (kontak + biaya) ---------- */
export const kontenQuery = queryOptions({
  queryKey: ["konten", "situs"],
  queryFn: async (): Promise<{ kontak: Kontak; biaya: ItemBiaya[] }> => {
    const bawaan = { kontak: kontakBawaan as Kontak, biaya: biayaBawaan as ItemBiaya[] };
    try {
      const rows = await ambilKontenSitus();
      const k = kontakSchema.safeParse(rows.find((r) => r.kunci === "kontak")?.nilai);
      const b = biayaSchema.safeParse(rows.find((r) => r.kunci === "biaya")?.nilai);
      const kontak = k.success ? k.data : bawaan.kontak;
      return { kontak: { ...kontak, instagram: kontak.instagram ?? INSTAGRAM_BAWAAN }, biaya: b.success ? b.data : bawaan.biaya };
    } catch {
      // Basis data belum siap atau terputus: situs tetap tampil dengan data bawaan.
      return { ...bawaan, kontak: { ...bawaan.kontak, instagram: INSTAGRAM_BAWAAN } };
    }
  },
  staleTime: 60_000,
});

/* ---------- Berita ---------- */
export type Berita = {
  slug: string;
  tanggal: string;
  kategori: "Pengumuman" | "Berita" | "Panduan";
  judul: string;
  ringkas: string;
  isi: string[];
};
export const KATEGORI_BERITA = ["Pengumuman", "Berita", "Panduan"] as const;

export function pecahParagraf(isi: string) {
  return isi
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}
type BeritaRow = { slug: string; tanggal: string; kategori: string; judul: string; ringkas: string; isi: string };
function keBerita(r: BeritaRow): Berita {
  return { ...r, kategori: r.kategori as Berita["kategori"], isi: pecahParagraf(r.isi) };
}

export const beritaListQuery = queryOptions({
  queryKey: ["konten", "berita"],
  queryFn: async (): Promise<Berita[]> => {
    try {
      return (await ambilDaftarBerita()).map(keBerita);
    } catch {
      return beritaBawaan;
    }
  },
  staleTime: 60_000,
});

export const beritaDetailQuery = (slug: string) =>
  queryOptions({
    queryKey: ["konten", "berita", slug],
    queryFn: async (): Promise<Berita | null> => {
      try {
        const r = await ambilBeritaSlug({ data: { slug } });
        return r ? keBerita(r) : null;
      } catch {
        return beritaBawaan.find((b) => b.slug === slug) ?? null;
      }
    },
    staleTime: 60_000,
  });

/** Untuk panel panitia: semua berita termasuk draf, lewat sesi panitia. */
async function ambilBeritaAdmin() {
  const { data, error } = await supabase
    .from("berita")
    .select("id, slug, tanggal, kategori, judul, ringkas, isi, dipublikasikan, updated_at")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}
export const beritaAdminQuery = queryOptions({ queryKey: ["panitia", "berita"], queryFn: ambilBeritaAdmin });
export type BeritaAdmin = Awaited<ReturnType<typeof ambilBeritaAdmin>>[number];

export const beritaFormSchema = z.object({
  judul: z.string().trim().min(3, "Judul minimal 3 huruf.").max(200, "Judul maksimal 200 karakter."),
  slug: z
    .string()
    .trim()
    .min(1, "Isi alamat berita.")
    .max(100, "Alamat terlalu panjang.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Gunakan huruf kecil, angka, dan tanda hubung saja."),
  kategori: z.enum(KATEGORI_BERITA),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal."),
  ringkas: z.string().trim().min(1, "Isi ringkasan.").max(400, "Ringkasan maksimal 400 karakter."),
  isi: z.string().trim().min(1, "Isi berita.").max(20000, "Isi berita terlalu panjang."),
  dipublikasikan: z.boolean(),
});

/** Ubah galat zod menjadi peta "jalur isian" -> pesan pertama. */
export function petaGalat(err: z.ZodError) {
  const peta: Record<string, string> = {};
  for (const i of err.issues) {
    const k = i.path.join(".");
    if (!(k in peta)) peta[k] = i.message;
  }
  return peta;
}

export function buatSlug(judul: string) {
  return judul
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
