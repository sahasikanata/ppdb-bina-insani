import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FormAlert, TextArea } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import {
  BUCKET_BERKAS,
  pendaftaranQuery,
  pesanError,
  type PendaftaranDenganGelombang,
} from "@/lib/akun";
import { rupiah } from "@/lib/gelombang";
import { kontenQuery } from "@/lib/konten";
import {
  EKSTENSI_BUKTI,
  MAKS_BUKTI_BYTES,
  MIME_BUKTI,
  labelPembayaran,
  pembayaranSayaQuery,
  rekeningQuery,
  type StatusPembayaran,
} from "@/lib/pembayaran";
import { formatBytes } from "@/lib/ppdb-queries";
import { waktuWIB } from "@/lib/waktu";

export const Route = createFileRoute("/_authenticated/akun/daftar-ulang")({
  head: () => ({
    meta: [{ title: "Daftar Ulang — PPDB Bina Insani" }, { name: "robots", content: "noindex" }],
  }),
  component: HalamanDaftarUlang,
});

function HalamanDaftarUlang() {
  const { user } = Route.useRouteContext();
  const q = useQuery(pendaftaranQuery(user.id));
  const p = q.data;

  return (
    <section className="container-page max-w-3xl py-12 md:py-16">
      <h1 className="font-display-tight text-3xl md:text-4xl">Daftar ulang</h1>
      {q.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">Memuat…</p>
      ) : !p || (p.status !== "diterima" && p.status !== "terdaftar_ulang") ? (
        <div className="mt-8">
          <FormAlert tone="info">
            Halaman ini terbuka setelah Anda dinyatakan lolos seleksi. Lihat perkembangan
            pendaftaran Anda di{" "}
            <Link to="/akun" className="link-quiet">
              halaman Status
            </Link>
            .
          </FormAlert>
        </div>
      ) : (
        <IsiDaftarUlang p={p} userId={user.id} />
      )}
    </section>
  );
}

function IsiDaftarUlang({ p, userId }: { p: PendaftaranDenganGelombang; userId: string }) {
  const queryClient = useQueryClient();
  const konten = useQuery(kontenQuery);
  const rekening = useQuery({ ...rekeningQuery });
  const bayarQ = useQuery(pembayaranSayaQuery(p.id));
  const bayar = bayarQ.data ?? null;

  const biaya = konten.data?.biaya ?? [];
  const total = biaya.reduce((n, b) => n + b.jumlah, 0);
  const sudahLunas = p.status === "terdaftar_ulang" || bayar?.status === "lunas";

  const [file, setFile] = useState<File | null>(null);
  const [catatan, setCatatan] = useState("");
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [tersalin, setTersalin] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function salinNomor(nomor: string) {
    try {
      await navigator.clipboard.writeText(nomor.replace(/[^\d]/g, ""));
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      toast.error("Tidak dapat menyalin. Salin nomor secara manual.");
    }
  }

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

  async function kirim() {
    setGalat(null);
    if (!file) return setGalat("Pilih berkas bukti transfer terlebih dahulu.");
    if (!MIME_BUKTI.includes(file.type)) return setGalat("Format bukti harus PDF, JPG, atau PNG.");
    if (file.size > MAKS_BUKTI_BYTES)
      return setGalat(
        `Ukuran ${formatBytes(file.size)} melebihi batas ${formatBytes(MAKS_BUKTI_BYTES)}.`,
      );

    setBusy(true);
    const path = `${userId}/${p.id}/bukti/bukti-${Date.now()}.${EKSTENSI_BUKTI[file.type] ?? "bin"}`;
    const up = await supabase.storage
      .from(BUCKET_BERKAS)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) {
      setBusy(false);
      return setGalat(pesanError(up.error));
    }
    const { error } = await supabase.rpc("kirim_bukti_pembayaran", {
      _pendaftaran_id: p.id,
      _path: path,
      _nama_file: file.name,
      _catatan: catatan,
    });
    if (error) {
      await supabase.storage.from(BUCKET_BERKAS).remove([path]);
      setBusy(false);
      return setGalat(pesanError(error));
    }
    // Hapus bukti lama yang diganti (jika ada).
    if (bayar && bayar.bukti_path !== path)
      await supabase.storage.from(BUCKET_BERKAS).remove([bayar.bukti_path]);
    await queryClient.invalidateQueries({ queryKey: ["akun", "pembayaran"] });
    setBusy(false);
    setFile(null);
    setCatatan("");
    if (inputRef.current) inputRef.current.value = "";
    toast.success("Bukti transfer terkirim. Panitia akan memeriksanya.");
  }

  const status: keyof typeof labelPembayaran = sudahLunas
    ? "lunas"
    : ((bayar?.status as StatusPembayaran | undefined) ?? "belum_bayar");
  const bolehKirim = !sudahLunas;

  return (
    <div className="mt-8 space-y-12">
      <p className="max-w-xl leading-relaxed text-muted-foreground">
        Selamat, Anda lolos seleksi. Selesaikan daftar ulang dengan transfer sesuai rincian di
        bawah, lalu unggah bukti transfernya.
      </p>

      <section
        aria-labelledby="judul-status"
        className="rounded-sm border border-border bg-card p-5"
      >
        <h2 id="judul-status" className="text-base font-semibold">
          Status pembayaran
        </h2>
        <p className="mt-2 text-lg font-medium">{labelPembayaran[status]}</p>
        {sudahLunas ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Pembayaran Anda sudah dikonfirmasi. Daftar ulang selesai.
          </p>
        ) : status === "menunggu_konfirmasi" ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Bukti sudah kami terima dan sedang diperiksa panitia. Anda tidak perlu mengirim ulang.
          </p>
        ) : status === "ditolak" ? (
          <div className="mt-3">
            <FormAlert>
              <strong className="font-medium">Bukti belum dapat diterima.</strong>{" "}
              {bayar?.catatan_panitia}
            </FormAlert>
            <p className="mt-3 text-sm text-muted-foreground">
              Unggah bukti yang baru di bawah ini.
            </p>
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Belum ada bukti transfer yang dikirim.
          </p>
        )}
        {bayar ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Bukti terakhir: {bayar.nama_file}, dikirim {waktuWIB(bayar.updated_at)}.{" "}
            <button
              type="button"
              onClick={() => lihatBukti(bayar.bukti_path)}
              className="link-quiet"
            >
              Lihat
            </button>
          </p>
        ) : null}
      </section>

      <section aria-labelledby="judul-biaya">
        <h2 id="judul-biaya" className="text-base font-semibold">
          Rincian biaya
        </h2>
        {konten.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Memuat…</p>
        ) : (
          <>
            <ul className="mt-3 border-t border-border">
              {biaya.map((b, i) => (
                <li
                  key={i}
                  className="flex items-baseline justify-between gap-4 border-b border-border py-3"
                >
                  <span>{b.item}</span>
                  <span className="tabular-nums">{rupiah(b.jumlah)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between gap-4">
              <span className="font-medium">Total yang ditransfer</span>
              <span className="text-xl font-semibold tabular-nums">{rupiah(total)}</span>
            </div>
          </>
        )}
      </section>

      <section aria-labelledby="judul-rekening">
        <h2 id="judul-rekening" className="text-base font-semibold">
          Rekening tujuan
        </h2>
        {rekening.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Memuat…</p>
        ) : rekening.data ? (
          <dl className="mt-3 grid gap-4 rounded-sm border border-border p-5 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted-foreground">Bank</dt>
              <dd className="mt-1 font-medium">{rekening.data.bank}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Nomor rekening</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium tabular-nums">
                {rekening.data.nomor}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => salinNomor(rekening.data!.nomor)}
                  aria-label="Salin nomor rekening"
                >
                  {tersalin ? <Check /> : <Copy />}
                  {tersalin ? "Tersalin" : "Salin"}
                </Button>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Atas nama</dt>
              <dd className="mt-1 font-medium">{rekening.data.atasNama}</dd>
            </div>
            {rekening.data.petunjuk ? (
              <p className="text-sm text-muted-foreground sm:col-span-3">
                {rekening.data.petunjuk}
              </p>
            ) : null}
          </dl>
        ) : (
          <div className="mt-3">
            <FormAlert tone="info">
              Rekening tujuan belum tersedia. Hubungi panitia lewat WhatsApp sebelum melakukan
              transfer.
            </FormAlert>
          </div>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          Pastikan nama dan nomor rekening sama dengan yang tertera di sini. Pondok tidak pernah
          meminta transfer ke rekening pribadi.
        </p>
      </section>

      {bolehKirim && status !== "menunggu_konfirmasi" ? (
        <section aria-labelledby="judul-unggah">
          <h2 id="judul-unggah" className="text-base font-semibold">
            Unggah bukti transfer
          </h2>
          <form
            className="mt-4 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void kirim();
            }}
          >
            <Field
              label="Berkas bukti"
              htmlFor="bukti"
              hint={`PDF, JPG, atau PNG, maksimal ${formatBytes(MAKS_BUKTI_BYTES)}.`}
            >
              <input
                ref={inputRef}
                id="bukti"
                type="file"
                accept={MIME_BUKTI.join(",")}
                disabled={busy}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-4 file:rounded-sm file:border file:border-foreground/80 file:bg-transparent file:px-4 file:py-2 file:text-sm"
              />
            </Field>
            <Field
              label="Catatan untuk panitia (opsional)"
              htmlFor="catatan"
              hint={`${catatan.length}/300 karakter.`}
            >
              <TextArea
                id="catatan"
                rows={2}
                maxLength={300}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                disabled={busy}
              />
            </Field>
            {galat ? <FormAlert>{galat}</FormAlert> : null}
            <Button type="submit" disabled={busy || !file}>
              {busy ? "Mengirim…" : "Kirim bukti transfer"}
            </Button>
          </form>
        </section>
      ) : null}

      {status === "menunggu_konfirmasi" ? (
        <section aria-labelledby="judul-ganti">
          <h2 id="judul-ganti" className="text-base font-semibold">
            Salah mengirim bukti?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Anda bisa mengganti bukti selama panitia belum mengonfirmasi.
          </p>
          <form
            className="mt-5 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void kirim();
            }}
          >
            <Field
              label="Berkas bukti pengganti"
              htmlFor="bukti-ganti"
              hint={`PDF, JPG, atau PNG, maksimal ${formatBytes(MAKS_BUKTI_BYTES)}.`}
            >
              <input
                ref={inputRef}
                id="bukti-ganti"
                type="file"
                accept={MIME_BUKTI.join(",")}
                disabled={busy}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-4 file:rounded-sm file:border file:border-foreground/80 file:bg-transparent file:px-4 file:py-2 file:text-sm"
              />
            </Field>
            {galat ? <FormAlert>{galat}</FormAlert> : null}
            <Button type="submit" variant="outline" disabled={busy || !file}>
              {busy ? "Mengirim…" : "Ganti bukti transfer"}
            </Button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
