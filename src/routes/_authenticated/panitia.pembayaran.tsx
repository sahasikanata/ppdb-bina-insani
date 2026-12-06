import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FormAlert, TextArea } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET_BERKAS, pesanError } from "@/lib/akun";
import { rupiah } from "@/lib/gelombang";
import {
  diterimaQuery,
  labelPembayaran,
  pembayaranAdminQuery,
  type PembayaranAdmin,
} from "@/lib/pembayaran";
import { waktuWIB } from "@/lib/waktu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/panitia/pembayaran")({
  head: () => ({
    meta: [{ title: "Pembayaran — Panel Panitia" }, { name: "robots", content: "noindex" }],
  }),
  component: HalamanPembayaran,
});

type Tab = "menunggu_konfirmasi" | "belum_bayar" | "lunas" | "ditolak";
const urutanTab: { id: Tab; label: string }[] = [
  { id: "menunggu_konfirmasi", label: "Menunggu konfirmasi" },
  { id: "belum_bayar", label: "Belum bayar" },
  { id: "lunas", label: "Lunas" },
  { id: "ditolak", label: "Perlu diperbaiki" },
];

function HalamanPembayaran() {
  const { bisaVerifikasi } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const bayarQ = useQuery(pembayaranAdminQuery);
  const diterimaQ = useQuery(diterimaQuery);
  const [tab, setTab] = useState<Tab>("menunggu_konfirmasi");
  const [terima, setTerima] = useState<PembayaranAdmin | null>(null);
  const [tolak, setTolak] = useState<PembayaranAdmin | null>(null);
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const bayar = bayarQ.data ?? [];
  const sudahBayar = new Set(bayar.map((b) => b.pendaftaran_id));
  const belumBayar = (diterimaQ.data ?? []).filter((d) => !sudahBayar.has(d.id));
  const jumlah: Record<Tab, number> = {
    menunggu_konfirmasi: bayar.filter((b) => b.status === "menunggu_konfirmasi").length,
    belum_bayar: belumBayar.length,
    lunas: bayar.filter((b) => b.status === "lunas").length,
    ditolak: bayar.filter((b) => b.status === "ditolak").length,
  };
  const tampil = tab === "belum_bayar" ? [] : bayar.filter((b) => b.status === tab);

  async function lihatBukti(path: string) {
    const w = window.open("", "_blank");
    const { data, error } = await supabase.storage.from(BUCKET_BERKAS).createSignedUrl(path, 300);
    if (error || !data) {
      w?.close();
      toast.error("Bukti tidak dapat dibuka.");
      return;
    }
    if (w) w.location.href = data.signedUrl;
  }

  const putuskan = useMutation({
    mutationFn: async (v: { id: string; terima: boolean; catatan: string }) => {
      const { error } = await supabase.rpc("putuskan_pembayaran", {
        _id: v.id,
        _terima: v.terima,
        _catatan: v.catatan,
      });
      if (error) throw error;
      return v.terima;
    },
    onSuccess: async (diterima) => {
      setTerima(null);
      setTolak(null);
      setAlasan("");
      setGalat(null);
      await queryClient.invalidateQueries({ queryKey: ["panitia"] });
      toast.success(
        diterima
          ? "Pembayaran dikonfirmasi. Pendaftar kini Terdaftar Ulang."
          : "Bukti ditolak. Pendaftar diminta mengunggah ulang.",
      );
    },
    onError: (e) => setGalat(pesanError(e)),
  });

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-tight">Pembayaran</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Periksa bukti transfer daftar ulang. Pembayaran yang diterima otomatis mengubah status
        pendaftar menjadi Terdaftar Ulang.
      </p>

      {!bisaVerifikasi ? (
        <div className="mt-6">
          <FormAlert tone="info">
            Anda hanya dapat melihat halaman ini. Keputusan pembayaran hanya bisa dibuat panitia.
          </FormAlert>
        </div>
      ) : null}

      <div
        className="mt-6 -mx-1 flex flex-wrap gap-1 border-t border-border pt-4"
        role="tablist"
        aria-label="Saring pembayaran"
      >
        {urutanTab.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-sm px-3 py-1.5 text-sm transition-colors",
              tab === t.id
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label} <span className="ml-1 text-xs tabular-nums opacity-70">{jumlah[t.id]}</span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        {bayarQ.isPending || diterimaQ.isPending ? (
          <p className="py-12 text-sm text-muted-foreground">Memuat…</p>
        ) : bayarQ.isError ? (
          <FormAlert>{pesanError(bayarQ.error)}</FormAlert>
        ) : tab === "belum_bayar" ? (
          belumBayar.length === 0 ? (
            <Kosong teks="Semua pendaftar yang diterima sudah mengirim bukti." />
          ) : (
            <ul className="border-t border-border">
              {belumBayar.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-4"
                >
                  <div>
                    <Link
                      to="/panitia/$id"
                      params={{ id: d.id }}
                      className="font-medium link-quiet"
                    >
                      {d.nama_lengkap || "Tanpa nama"}
                    </Link>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {d.nomor_pendaftaran ?? "Belum bernomor"}
                      {d.kampus ? `, ${d.kampus}` : ""}
                    </p>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {labelPembayaran.belum_bayar}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : tampil.length === 0 ? (
          <Kosong
            teks={
              tab === "menunggu_konfirmasi"
                ? "Tidak ada bukti yang menunggu konfirmasi."
                : "Belum ada data."
            }
          />
        ) : (
          <ul className="border-t border-border">
            {tampil.map((b) => (
              <li key={b.id} className="border-b border-border py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to="/panitia/$id"
                      params={{ id: b.pendaftaran_id }}
                      className="font-medium link-quiet"
                    >
                      {b.pendaftaran?.nama_lengkap || "Tanpa nama"}
                    </Link>
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {b.pendaftaran?.nomor_pendaftaran ?? "Belum bernomor"}
                      {b.pendaftaran?.kampus ? `, ${b.pendaftaran.kampus}` : ""}
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {b.nama_file}, dikirim {waktuWIB(b.updated_at)}
                    </p>
                    {b.catatan_pendaftar ? (
                      <p className="mt-1 text-sm">Catatan pendaftar: {b.catatan_pendaftar}</p>
                    ) : null}
                    {b.status === "ditolak" && b.catatan_panitia ? (
                      <p className="mt-1 text-sm text-clay">
                        Alasan penolakan: {b.catatan_panitia}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{rupiah(b.jumlah)}</p>
                    <p className="text-sm text-muted-foreground">
                      {labelPembayaran[b.status as keyof typeof labelPembayaran]}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => lihatBukti(b.bukti_path)}
                  >
                    Lihat bukti
                  </Button>
                  {bisaVerifikasi && b.status === "menunggu_konfirmasi" ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setGalat(null);
                          setTerima(b);
                        }}
                      >
                        Terima pembayaran
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          setGalat(null);
                          setAlasan("");
                          setTolak(b);
                        }}
                      >
                        Tolak
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AlertDialog open={!!terima} onOpenChange={(o) => !o && setTerima(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Terima pembayaran ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {terima
                ? `${rupiah(terima.jumlah)} dari ${terima.pendaftaran?.nama_lengkap ?? "pendaftar"}. `
                : ""}
              Status pendaftar berubah menjadi Terdaftar Ulang. Pastikan dana sudah masuk ke
              rekening pondok.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {galat ? <FormAlert>{galat}</FormAlert> : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={putuskan.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (terima) putuskan.mutate({ id: terima.id, terima: true, catatan: "" });
              }}
            >
              {putuskan.isPending ? "Memproses…" : "Ya, terima"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!tolak} onOpenChange={(o) => !o && setTolak(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tolak bukti pembayaran</AlertDialogTitle>
            <AlertDialogDescription>
              Tulis alasannya agar {tolak?.pendaftaran?.nama_lengkap ?? "pendaftar"} tahu apa yang
              harus diperbaiki. Alasan ini tampil di halaman daftar ulangnya.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <TextArea
            aria-label="Alasan penolakan"
            rows={3}
            maxLength={2000}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Contoh: Nominal transfer tidak sesuai, seharusnya Rp2.500.000."
          />
          {galat ? <FormAlert>{galat}</FormAlert> : null}
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={putuskan.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (tolak) putuskan.mutate({ id: tolak.id, terima: false, catatan: alasan });
              }}
            >
              {putuskan.isPending ? "Memproses…" : "Tolak bukti"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Kosong({ teks }: { teks: string }) {
  return (
    <p className="border-y border-border py-14 text-center text-sm text-muted-foreground">{teks}</p>
  );
}
