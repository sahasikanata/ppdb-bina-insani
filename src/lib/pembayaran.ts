import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Pembayaran = Database["public"]["Tables"]["pembayaran"]["Row"];
export type StatusPembayaran = "menunggu_konfirmasi" | "lunas" | "ditolak";

export const labelPembayaran: Record<StatusPembayaran | "belum_bayar", string> = {
  belum_bayar: "Menunggu pembayaran",
  menunggu_konfirmasi: "Menunggu konfirmasi",
  lunas: "Lunas",
  ditolak: "Perlu diperbaiki",
};

export const MAKS_BUKTI_BYTES = 2 * 1024 * 1024;
export const MIME_BUKTI = ["application/pdf", "image/jpeg", "image/png"];
export const EKSTENSI_BUKTI: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/* ---------- Rekening tujuan ---------- */
export const rekeningSchema = z.object({
  bank: z.string(),
  nomor: z.string(),
  atasNama: z.string(),
  petunjuk: z.string().optional().default(""),
});
export type Rekening = z.infer<typeof rekeningSchema>;

export const rekeningFormSchema = z.object({
  bank: z.string().trim().min(2, "Isi nama bank.").max(60, "Nama bank terlalu panjang."),
  nomor: z
    .string()
    .trim()
    .regex(/^[0-9][0-9 .-]{3,28}[0-9]$/, "Nomor rekening hanya berisi angka (5 sampai 30 digit)."),
  atasNama: z
    .string()
    .trim()
    .min(2, "Isi nama pemilik rekening.")
    .max(100, "Nama terlalu panjang."),
  petunjuk: z.string().trim().max(300, "Petunjuk maksimal 300 karakter."),
});

/** Hanya terbaca oleh staf dan calon santri yang sudah diterima (diatur RLS). Null bila belum diisi. */
export const rekeningQuery = queryOptions({
  queryKey: ["pembayaran", "rekening"],
  queryFn: async (): Promise<Rekening | null> => {
    const { data, error } = await supabase
      .from("konten_situs")
      .select("nilai")
      .eq("kunci", "rekening")
      .maybeSingle();
    if (error) throw new Error(error.message);
    const r = rekeningSchema.safeParse(data?.nilai);
    return r.success && r.data.nomor.trim() ? r.data : null;
  },
});

/* ---------- Pembayaran milik calon santri ---------- */
export const pembayaranSayaQuery = (pendaftaranId: string | undefined) =>
  queryOptions({
    queryKey: ["akun", "pembayaran", pendaftaranId ?? "none"],
    enabled: !!pendaftaranId,
    queryFn: async (): Promise<Pembayaran | null> => {
      if (!pendaftaranId) return null;
      const { data, error } = await supabase
        .from("pembayaran")
        .select("*")
        .eq("pendaftaran_id", pendaftaranId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
  });

/* ---------- Untuk panel panitia ---------- */
async function ambilPembayaranAdmin() {
  const { data, error } = await supabase
    .from("pembayaran")
    .select("*, pendaftaran(id, nama_lengkap, nomor_pendaftaran, kampus)")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}
export const pembayaranAdminQuery = queryOptions({
  queryKey: ["panitia", "pembayaran"],
  queryFn: ambilPembayaranAdmin,
});
export type PembayaranAdmin = Awaited<ReturnType<typeof ambilPembayaranAdmin>>[number];

async function ambilBelumBayar() {
  const { data, error } = await supabase
    .from("pendaftaran")
    .select("id, nama_lengkap, nomor_pendaftaran, kampus")
    .eq("status", "diterima")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data;
}
export const diterimaQuery = queryOptions({
  queryKey: ["panitia", "diterima"],
  queryFn: ambilBelumBayar,
});
export type PendaftarDiterima = Awaited<ReturnType<typeof ambilBelumBayar>>[number];
