import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type PemeriksaanRow = Database["public"]["Tables"]["pemeriksaan_berkas"]["Row"];
export type TemuanRow = Database["public"]["Tables"]["temuan_berkas"]["Row"];
export type RiwayatRow = Database["public"]["Tables"]["riwayat_verifikasi"]["Row"];

export const peranQuery = (userId: string) =>
  queryOptions({
    queryKey: ["peran", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
      return data.map((r) => r.role);
    },
    staleTime: 5 * 60_000,
  });

export const isStaff = (roles: AppRole[]) =>
  roles.some((r) => r === "panitia" || r === "pimpinan" || r === "super_admin");
export const bisaMemverifikasi = (roles: AppRole[]) =>
  roles.some((r) => r === "panitia" || r === "super_admin");

export const UKURAN_HALAMAN = 25;

export type FilterPendaftar = {
  /** "semua" = semua status selain draf */
  status: string;
  /** id gelombang, kosong = semua gelombang */
  gelombang: string;
  cari: string;
  /** mulai dari 0 */
  halaman: number;
};

/** Membersihkan kata kunci agar aman dipakai di filter PostgREST (tanpa koma, kurung, atau wildcard). */
function amankanCari(kata: string) {
  return kata.replace(/[^\p{L}\p{N}\s.\-/]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

const KOLOM_DAFTAR = "id, nomor_pendaftaran, nama_lengkap, kampus, prodi, status, diajukan_at, gelombang(id, nama, urutan)";

function bangunQuery(f: FilterPendaftar, hitung: boolean) {
  let q = supabase
    .from("pendaftaran")
    .select(KOLOM_DAFTAR, hitung ? { count: "exact" } : undefined)
    .neq("status", "draf");
  if (f.status !== "semua") q = q.eq("status", f.status as Database["public"]["Enums"]["status_pendaftaran"]);
  if (f.gelombang) q = q.eq("gelombang_id", f.gelombang);
  const kata = amankanCari(f.cari);
  if (kata) {
    const syarat = [`nama_lengkap.ilike.*${kata}*`, `nomor_pendaftaran.ilike.*${kata}*`, `kampus.ilike.*${kata}*`];
    // NIK hanya dicocokkan persis (16 digit), dan tidak pernah ikut dikirim ke daftar.
    if (/^\d{16}$/.test(kata)) syarat.push(`nik.eq.${kata}`);
    q = q.or(syarat.join(","));
  }
  return q;
}

async function ambilDaftarPendaftar(f: FilterPendaftar) {
  const dari = f.halaman * UKURAN_HALAMAN;
  const q = bangunQuery(f, true)
    .order("diajukan_at", { ascending: true })
    .order("id", { ascending: true })
    .range(dari, dari + UKURAN_HALAMAN - 1);
  const { data, error, count } = await q;
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0 };
}

export const daftarPendaftarQuery = (f: FilterPendaftar) =>
  queryOptions({
    queryKey: ["panitia", "pendaftar", f],
    queryFn: () => ambilDaftarPendaftar(f),
    placeholderData: keepPreviousData,
  });

/** Jumlah pendaftar per status (dihitung di database). */
export const ringkasanPendaftarQuery = (gelombang: string) =>
  queryOptions({
    queryKey: ["panitia", "ringkasan", gelombang],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ringkasan_pendaftar", gelombang ? { _gelombang: gelombang } : {});
      if (error) throw new Error(error.message);
      const peta: Record<string, number> = {};
      let semua = 0;
      for (const r of data ?? []) {
        peta[r.status] = Number(r.jumlah);
        semua += Number(r.jumlah);
      }
      peta["semua"] = semua;
      return peta;
    },
  });

/** Mengambil semua baris yang cocok (bertahap per 1.000) untuk diekspor. Batas aman 10.000 baris. */
export async function ambilSemuaUntukEkspor(f: Omit<FilterPendaftar, "halaman">) {
  const hasil: Awaited<ReturnType<typeof ambilDaftarPendaftar>>["rows"] = [];
  const UKURAN = 1000;
  for (let dari = 0; dari < 10_000; dari += UKURAN) {
    const { data, error } = await bangunQuery({ ...f, halaman: 0 }, false)
      .order("diajukan_at", { ascending: true })
      .order("id", { ascending: true })
      .range(dari, dari + UKURAN - 1);
    if (error) throw new Error(error.message);
    hasil.push(...(data ?? []));
    if (!data || data.length < UKURAN) break;
  }
  return hasil;
}
export type PendaftarRingkas = Awaited<ReturnType<typeof ambilDaftarPendaftar>>["rows"][number];

async function ambilDetailPendaftar(id: string) {
  const { data: p, error } = await supabase
    .from("pendaftaran")
    .select("*, gelombang(*), berkas_pendaftaran(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!p) return null;
  const [pem, riw, prof] = await Promise.all([
    supabase.from("pemeriksaan_berkas").select("*, temuan_berkas(*)").eq("pendaftaran_id", id),
    supabase
      .from("riwayat_verifikasi")
      .select("*")
      .eq("pendaftaran_id", id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, nama, email, whatsapp").eq("id", p.user_id).maybeSingle(),
  ]);
  if (pem.error) throw new Error(pem.error.message);
  if (riw.error) throw new Error(riw.error.message);
  const pemeriksaan = (pem.data ?? []).map((x) => ({
    ...x,
    temuan_berkas: [...(x.temuan_berkas ?? [])].sort((a, b) => a.urutan - b.urutan),
  }));
  const staffIds = new Set<string>();
  for (const r of riw.data ?? []) staffIds.add(r.oleh);
  for (const x of pemeriksaan)
    for (const t of x.temuan_berkas) if (t.ditinjau_oleh) staffIds.add(t.ditinjau_oleh);
  const staf = staffIds.size
    ? ((
        await supabase
          .from("profiles")
          .select("id, nama")
          .in("id", [...staffIds])
      ).data ?? [])
    : [];
  return {
    pendaftaran: p,
    akun: prof.data,
    pemeriksaan,
    riwayat: riw.data ?? [],
    namaStaf: Object.fromEntries(staf.map((s) => [s.id, s.nama || "Panitia"])) as Record<
      string,
      string
    >,
  };
}
export const detailPendaftarQuery = (id: string) =>
  queryOptions({ queryKey: ["panitia", "pendaftar", id], queryFn: () => ambilDetailPendaftar(id) });
export type DetailPendaftar = NonNullable<Awaited<ReturnType<typeof ambilDetailPendaftar>>>;
