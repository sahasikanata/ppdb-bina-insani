import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buatPesan, type JenisNotifikasi } from "./wa-template";
import { kirimWhatsApp } from "./wa-provider.server";

type Admin = SupabaseClient<Database>;

export type HasilNotifikasi = {
  status: "terkirim" | "gagal" | "dilewati";
  galat?: string;
  pesan: string;
};

/** Notifikasi serupa yang sudah terkirim dalam jendela ini dianggap duplikat (kecuali dipaksa). */
const JENDELA_DUPLIKAT_MS = 10 * 60 * 1000;

/**
 * Mengirim satu notifikasi WhatsApp untuk satu pendaftaran.
 * Isi pesan SELALU disusun dari data di database. Jenis notifikasi harus cocok dengan status
 * pendaftaran saat ini, sehingga fungsi ini tidak bisa dipakai untuk mengirim teks sembarang.
 */
export async function kirimNotifikasiWa(
  admin: Admin,
  opsi: { pendaftaranId: string; jenis: JenisNotifikasi; paksa: boolean; oleh: string },
): Promise<HasilNotifikasi> {
  const { pendaftaranId, jenis, paksa, oleh } = opsi;

  const { data: p } = await admin
    .from("pendaftaran")
    .select("id, user_id, nama_lengkap, nomor_pendaftaran, status, catatan_panitia")
    .eq("id", pendaftaranId)
    .maybeSingle();
  if (!p) throw new Error("Pendaftaran tidak ditemukan.");

  const { data: profil } = await admin.from("profiles").select("whatsapp, nama").eq("id", p.user_id).maybeSingle();
  const nomor = profil?.whatsapp ?? "";
  if (!/^628[0-9]{7,12}$/.test(nomor)) throw new Error("Nomor WhatsApp pendaftar tidak valid.");

  // Samakan jenis notifikasi dengan keadaan sebenarnya.
  let catatan: string | null = null;
  let jumlah: number | null = null;
  const salah = () => new Error("Status pendaftar sudah berubah, notifikasi tidak dikirim.");
  if (jenis === "terverifikasi" && p.status !== "terverifikasi") throw salah();
  if (jenis === "diterima" && p.status !== "diterima") throw salah();
  if (jenis === "perlu_perbaikan") {
    if (p.status !== "perlu_perbaikan") throw salah();
    catatan = p.catatan_panitia;
  }
  if (jenis === "lunas" || jenis === "bukti_ditolak") {
    const { data: b } = await admin
      .from("pembayaran")
      .select("status, jumlah, catatan_panitia")
      .eq("pendaftaran_id", p.id)
      .maybeSingle();
    if (jenis === "lunas") {
      if (p.status !== "terdaftar_ulang" || b?.status !== "lunas") throw salah();
      jumlah = b.jumlah;
    } else {
      if (b?.status !== "ditolak") throw salah();
      catatan = b.catatan_panitia;
    }
  }

  const situs = process.env["PUBLIC_SITE_URL"] ?? null;
  const pesan = buatPesan(jenis, { nama: p.nama_lengkap || profil?.nama || "", nomorPendaftaran: p.nomor_pendaftaran, catatan, jumlah, situs });

  const catat = async (status: HasilNotifikasi["status"], galat?: string) => {
    await admin.from("notifikasi_wa").insert({
      pendaftaran_id: p.id,
      jenis,
      nomor,
      pesan,
      status,
      galat: galat ?? null,
      dikirim_oleh: oleh,
    });
  };

  if (!paksa) {
    const sejak = new Date(Date.now() - JENDELA_DUPLIKAT_MS).toISOString();
    const { count } = await admin
      .from("notifikasi_wa")
      .select("id", { count: "exact", head: true })
      .eq("pendaftaran_id", p.id)
      .eq("jenis", jenis)
      .eq("status", "terkirim")
      .gte("created_at", sejak);
    if ((count ?? 0) > 0) return { status: "dilewati", galat: "Notifikasi yang sama baru saja terkirim.", pesan };
  }

  const hasil = await kirimWhatsApp(nomor, pesan);
  if (hasil.ok) {
    await catat("terkirim");
    return { status: "terkirim", pesan };
  }
  const status = hasil.dilewati ? "dilewati" : "gagal";
  await catat(status, hasil.galat);
  return { status, galat: hasil.galat, pesan };
}
