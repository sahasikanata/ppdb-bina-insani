import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert, SelectInput, TextInput } from "@/components/site/form";
import { StatusPill } from "@/components/site/StatusPill";
import { pesanError } from "@/lib/akun";
import { unduhCsv } from "@/lib/ekspor";
import {
  UKURAN_HALAMAN,
  ambilSemuaUntukEkspor,
  daftarPendaftarQuery,
  ringkasanPendaftarQuery,
  type PendaftarRingkas,
} from "@/lib/panitia";
import { statusLabel, type StatusPendaftaran } from "@/lib/pendaftaran-rules";
import { gelombangQuery } from "@/lib/ppdb-queries";
import { tanggalWIB } from "@/lib/waktu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/panitia/")({
  component: DaftarPendaftar,
});

const saringan = [
  { id: "menunggu_verifikasi", label: "Menunggu verifikasi" },
  { id: "perlu_perbaikan", label: "Perlu perbaikan" },
  { id: "terverifikasi", label: "Terverifikasi" },
  { id: "diterima", label: "Lanjut daftar ulang" },
  { id: "terdaftar_ulang", label: "Terdaftar ulang" },
  { id: "semua", label: "Semua" },
] as const;
type Saringan = (typeof saringan)[number]["id"];

function DaftarPendaftar() {
  const { bisaVerifikasi } = Route.useRouteContext();
  const [status, setStatus] = useState<Saringan>("menunggu_verifikasi");
  const [gelombang, setGelombang] = useState("");
  const [cariInput, setCariInput] = useState("");
  const [cari, setCari] = useState("");
  const [halaman, setHalaman] = useState(0);
  const [mengekspor, setMengekspor] = useState(false);

  // Pencarian ditunda sebentar agar tidak mengirim permintaan di setiap ketukan.
  useEffect(() => {
    const t = setTimeout(() => {
      setCari(cariInput);
      setHalaman(0);
    }, 300);
    return () => clearTimeout(t);
  }, [cariInput]);

  const filter = { status, gelombang, cari, halaman };
  const q = useQuery(daftarPendaftarQuery(filter));
  const ringkasan = useQuery(ringkasanPendaftarQuery(gelombang));
  const gelombangQ = useQuery(gelombangQuery);

  const rows = q.data?.rows ?? [];
  const total = q.data?.total ?? 0;
  const jumlahHalaman = Math.max(1, Math.ceil(total / UKURAN_HALAMAN));
  const dari = total === 0 ? 0 : halaman * UKURAN_HALAMAN + 1;
  const sampai = Math.min(total, (halaman + 1) * UKURAN_HALAMAN);
  const hitung = (s: Saringan) => ringkasan.data?.[s] ?? 0;
  const adaFilter = !!cari.trim() || !!gelombang || status !== "semua";

  async function ekspor() {
    setMengekspor(true);
    try {
      const baris = await ambilSemuaUntukEkspor({ status, gelombang, cari });
      unduhCsv(`pendaftar-${new Date().toISOString().slice(0, 10)}.csv`, [
        ["Nomor pendaftaran", "Nama lengkap", "Kampus", "Program studi", "Gelombang", "Status", "Diajukan"],
        ...baris.map((r) => [
          r.nomor_pendaftaran,
          r.nama_lengkap,
          r.kampus,
          r.prodi,
          r.gelombang?.nama,
          statusLabel[r.status as StatusPendaftaran] ?? r.status,
          r.diajukan_at ? tanggalWIB(r.diajukan_at) : "",
        ]),
      ]);
      toast.success(`${baris.length} baris diekspor.`);
    } catch (e) {
      toast.error(pesanError(e));
    } finally {
      setMengekspor(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pendaftar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Periksa data dan berkas, lalu lanjutkan pendaftar ke tahap berikutnya.</p>
        </div>
        <div className="flex items-end gap-6">
          <dl className="text-sm">
            <dt className="text-muted-foreground">Antre verifikasi</dt>
            <dd className="mt-0.5 text-2xl font-semibold tabular-nums">{hitung("menunggu_verifikasi")}</dd>
          </dl>
          {bisaVerifikasi ? (
            <Button type="button" variant="outline" size="sm" onClick={ekspor} disabled={mengekspor || total === 0}>
              <Download /> {mengekspor ? "Mengekspor…" : "Ekspor CSV"}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex flex-wrap gap-1" role="tablist" aria-label="Saring status">
          {saringan.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={status === s.id}
              onClick={() => {
                setStatus(s.id);
                setHalaman(0);
              }}
              className={cn(
                "rounded-sm px-3 py-1.5 text-sm transition-colors",
                status === s.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s.label} <span className="ml-1 text-xs tabular-nums opacity-70">{ringkasan.isPending ? "…" : hitung(s.id)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <SelectInput
            aria-label="Gelombang"
            value={gelombang}
            onChange={(e) => {
              setGelombang(e.target.value);
              setHalaman(0);
            }}
            className="h-10 sm:w-44"
          >
            <option value="">Semua gelombang</option>
            {(gelombangQ.data ?? []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.nama}
              </option>
            ))}
          </SelectInput>
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <TextInput
              type="search"
              aria-label="Cari pendaftar"
              placeholder="Cari nama, nomor, kampus, atau NIK"
              value={cariInput}
              onChange={(e) => setCariInput(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
        </div>
      </div>

      <div className="mt-6">
        {q.isPending ? (
          <p className="py-16 text-sm text-muted-foreground">Memuat…</p>
        ) : q.isError ? (
          <FormAlert>{pesanError(q.error)}</FormAlert>
        ) : rows.length === 0 ? (
          <p className="border-y border-border py-16 text-center text-muted-foreground">
            {adaFilter ? "Tidak ada pendaftar yang cocok dengan saringan ini." : "Belum ada pendaftaran yang diajukan."}
          </p>
        ) : (
          <>
            <ul className={cn("border-t border-border transition-opacity", q.isPlaceholderData && "opacity-60")}>
              {rows.map((r) => (
                <Baris key={r.id} r={r} />
              ))}
            </ul>
            <nav aria-label="Halaman" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <p className="text-muted-foreground tabular-nums">
                Menampilkan {dari} sampai {sampai} dari {total}
              </p>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled={halaman === 0} onClick={() => setHalaman((h) => Math.max(0, h - 1))}>
                  <ChevronLeft /> Sebelumnya
                </Button>
                <span className="px-2 tabular-nums text-muted-foreground">
                  {halaman + 1} / {jumlahHalaman}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={halaman + 1 >= jumlahHalaman}
                  onClick={() => setHalaman((h) => h + 1)}
                >
                  Berikutnya <ChevronRight />
                </Button>
              </div>
            </nav>
          </>
        )}
      </div>
    </div>
  );
}

function Baris({ r }: { r: PendaftarRingkas }) {
  return (
    <li className="border-b border-border">
      <Link
        to="/panitia/$id"
        params={{ id: r.id }}
        className="group grid gap-3 py-4 transition-colors hover:bg-card md:grid-cols-12 md:items-center md:gap-6 md:px-3"
      >
        <span className="text-sm tabular-nums md:col-span-2">{r.nomor_pendaftaran ?? "—"}</span>
        <span className="md:col-span-5">
          <span className="block text-base font-medium leading-snug">{r.nama_lengkap || "Tanpa nama"}</span>
          <span className="block text-sm text-muted-foreground">{[r.kampus, r.prodi].filter(Boolean).join(", ") || "—"}</span>
        </span>
        <span className="text-sm text-muted-foreground md:col-span-3">
          {r.gelombang?.nama}
          {r.diajukan_at ? <span className="block text-xs tabular-nums">{tanggalWIB(r.diajukan_at)}</span> : null}
        </span>
        <span className="flex items-center justify-between gap-3 md:col-span-2 md:justify-end">
          <StatusPill status={r.status as StatusPendaftaran} />
          <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </span>
      </Link>
    </li>
  );
}
