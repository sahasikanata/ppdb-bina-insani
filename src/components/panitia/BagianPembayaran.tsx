import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { rupiah } from "@/lib/gelombang";
import { labelPembayaran, pembayaranSayaQuery } from "@/lib/pembayaran";
import type { StatusPendaftaran } from "@/lib/pendaftaran-rules";
import { waktuWIB } from "@/lib/waktu";

/** Ringkasan pembayaran daftar ulang satu pendaftar, untuk halaman detail panitia. */
export function BagianPembayaran({
  pendaftaranId,
  status,
}: {
  pendaftaranId: string;
  status: StatusPendaftaran;
}) {
  const q = useQuery(pembayaranSayaQuery(pendaftaranId));
  const b = q.data;
  if (q.isPending) return null;
  // Hanya relevan setelah pendaftar lolos seleksi, atau bila sudah ada bukti.
  if (!b && status !== "diterima" && status !== "terdaftar_ulang") return null;

  const label = b
    ? labelPembayaran[b.status as keyof typeof labelPembayaran]
    : labelPembayaran.belum_bayar;
  return (
    <section
      aria-labelledby="judul-pembayaran"
      className="rounded-sm border border-border bg-card p-5"
    >
      <h2 id="judul-pembayaran" className="text-base font-semibold">
        Pembayaran daftar ulang
      </h2>
      <p className="mt-3 text-lg font-medium">{label}</p>
      {b ? (
        <p className="mt-1 text-sm text-muted-foreground">
          {rupiah(b.jumlah)}, bukti {b.nama_file}, dikirim {waktuWIB(b.updated_at)}
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          Pendaftar belum mengirim bukti transfer.
        </p>
      )}
      {b?.status === "ditolak" && b.catatan_panitia ? (
        <p className="mt-2 text-sm text-clay">Alasan penolakan: {b.catatan_panitia}</p>
      ) : null}
      <p className="mt-4 text-sm">
        <Link to="/panitia/pembayaran" className="link-quiet">
          Buka halaman Pembayaran
        </Link>
      </p>
    </section>
  );
}
