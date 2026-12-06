import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { kirimNotifikasi } from "./notifikasi.functions";
import type { JenisNotifikasi } from "./wa-template";

/** Riwayat notifikasi satu pendaftar (hanya terbaca oleh staf lewat RLS). */
export const notifikasiQuery = (pendaftaranId: string) =>
  queryOptions({
    queryKey: ["panitia", "notifikasi", pendaftaranId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifikasi_wa")
        .select("id, jenis, status, galat, created_at")
        .eq("pendaftaran_id", pendaftaranId)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw new Error(error.message);
      return data;
    },
  });

/**
 * Mengembalikan fungsi untuk mengirim notifikasi WhatsApp lewat server. Selalu memberi tahu panitia
 * hasilnya lewat toast, dan tidak pernah melempar galat supaya alur utama (verifikasi, pembayaran) tidak terganggu.
 */
export function useKirimNotifikasi() {
  const kirim = useServerFn(kirimNotifikasi);
  const queryClient = useQueryClient();
  return async (pendaftaranId: string, jenis: JenisNotifikasi, opsi: { paksa?: boolean } = {}) => {
    try {
      const hasil = await kirim({ data: { pendaftaranId, jenis, paksa: opsi.paksa ?? false } });
      if (hasil.status === "terkirim") toast.success("Notifikasi WhatsApp terkirim.");
      else if (hasil.status === "dilewati")
        toast.info(
          `${hasil.galat ?? "Notifikasi dilewati."} Kirim manual lewat tombol "Buka di WhatsApp" di halaman pendaftar.`,
        );
      else toast.error(`Notifikasi WhatsApp gagal: ${hasil.galat ?? "tidak diketahui"}`);
      await queryClient.invalidateQueries({ queryKey: ["panitia", "notifikasi", pendaftaranId] });
      return hasil;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Notifikasi WhatsApp tidak dapat dikirim.");
      return null;
    }
  };
}
