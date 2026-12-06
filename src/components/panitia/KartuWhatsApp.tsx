import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { waLink } from "@/data/ppdb";
import type { StatusPendaftaran } from "@/lib/pendaftaran-rules";
import { tampilNomorHp } from "@/lib/pendaftaran-rules";
import { notifikasiQuery, useKirimNotifikasi } from "@/lib/notifikasi";
import { waktuWIB } from "@/lib/waktu";
import { buatPesan, labelJenis, type JenisNotifikasi } from "@/lib/wa-template";

const jenisUntukStatus: Partial<Record<StatusPendaftaran, JenisNotifikasi>> = {
  terverifikasi: "terverifikasi",
  perlu_perbaikan: "perlu_perbaikan",
  diterima: "diterima",
  terdaftar_ulang: "lunas",
};
const labelStatus = { terkirim: "Terkirim", gagal: "Gagal", dilewati: "Dilewati" } as const;

export function KartuWhatsApp(props: {
  pendaftaranId: string;
  nama: string | null;
  nomorPendaftaran: string | null;
  status: StatusPendaftaran;
  catatan: string | null;
  whatsapp: string | null;
  bisaKirim: boolean;
}) {
  const kirim = useKirimNotifikasi();
  const riwayat = useQuery(notifikasiQuery(props.pendaftaranId));
  const [sibuk, setSibuk] = useState(false);

  const jenis = jenisUntukStatus[props.status];
  const pesan = jenis
    ? buatPesan(jenis, {
        nama: props.nama ?? "",
        nomorPendaftaran: props.nomorPendaftaran,
        catatan: props.catatan,
        situs: typeof window !== "undefined" ? window.location.origin : null,
      })
    : null;

  return (
    <section aria-labelledby="judul-wa" className="rounded-sm border border-border bg-card p-5">
      <h2 id="judul-wa" className="text-base font-semibold">
        Pesan WhatsApp
      </h2>

      {!jenis || !pesan ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Belum ada pesan otomatis untuk status ini.
        </p>
      ) : !props.whatsapp ? (
        <p className="mt-3 text-sm text-destructive">
          Pendaftar ini belum punya nomor WhatsApp yang valid.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted-foreground">
            {labelJenis[jenis]}, ke {tampilNomorHp(props.whatsapp)}
          </p>
          <pre className="mt-3 max-h-56 overflow-auto rounded-sm border border-border bg-background p-3 text-sm whitespace-pre-wrap">
            {pesan}
          </pre>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {props.bisaKirim ? (
              <Button
                type="button"
                size="sm"
                disabled={sibuk}
                onClick={async () => {
                  setSibuk(true);
                  await kirim(props.pendaftaranId, jenis, { paksa: true });
                  setSibuk(false);
                }}
              >
                {sibuk ? "Mengirim…" : "Kirim otomatis"}
              </Button>
            ) : null}
            <Button asChild type="button" variant="outline" size="sm">
              <a href={waLink(props.whatsapp, pesan)} target="_blank" rel="noreferrer">
                Buka di WhatsApp
              </a>
            </Button>
          </div>
        </>
      )}

      {riwayat.data && riwayat.data.length > 0 ? (
        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-sm font-medium">Riwayat pengiriman</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {riwayat.data.map((r) => (
              <li key={r.id}>
                <span
                  className={
                    r.status === "terkirim"
                      ? "text-primary"
                      : r.status === "gagal"
                        ? "text-destructive"
                        : "text-muted-foreground"
                  }
                >
                  {labelStatus[r.status as keyof typeof labelStatus] ?? r.status}
                </span>
                {", "}
                {labelJenis[r.jenis as JenisNotifikasi] ?? r.jenis}
                <span className="block text-muted-foreground">
                  {waktuWIB(r.created_at)}
                  {r.galat ? `, ${r.galat}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
