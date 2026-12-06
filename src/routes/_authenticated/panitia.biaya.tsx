import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FormAlert, TextArea, TextInput } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import { pesanError } from "@/lib/akun";
import { rupiah } from "@/lib/gelombang";
import { biayaFormSchema, kontenQuery, petaGalat, type ItemBiaya } from "@/lib/konten";
import { rekeningFormSchema, rekeningQuery } from "@/lib/pembayaran";

export const Route = createFileRoute("/_authenticated/panitia/biaya")({
  component: HalamanBiaya,
});

function HalamanBiaya() {
  const { bisaVerifikasi } = Route.useRouteContext();
  const q = useQuery(kontenQuery);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Biaya daftar ulang</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Rincian yang tampil di halaman Biaya. Total dihitung otomatis dari semua komponen.
      </p>
      {q.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">Memuat…</p>
      ) : q.data ? (
        <FormBiaya awal={q.data.biaya} bisaUbah={bisaVerifikasi} />
      ) : null}
      <hr className="my-12 border-border" />
      <h2 className="text-xl font-semibold tracking-tight">Rekening tujuan transfer</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Hanya terlihat oleh panitia dan calon santri yang sudah dinyatakan lolos. Tidak tampil di
        halaman publik.
      </p>
      <BagianRekening bisaUbah={bisaVerifikasi} />
    </div>
  );
}

function BagianRekening({ bisaUbah }: { bisaUbah: boolean }) {
  const q = useQuery(rekeningQuery);
  if (q.isPending) return <p className="mt-6 text-sm text-muted-foreground">Memuat…</p>;
  if (q.isError)
    return (
      <div className="mt-6">
        <FormAlert>{pesanError(q.error)}</FormAlert>
      </div>
    );
  return <FormRekening awal={q.data} bisaUbah={bisaUbah} />;
}

function FormRekening({
  awal,
  bisaUbah,
}: {
  awal: { bank: string; nomor: string; atasNama: string; petunjuk?: string } | null;
  bisaUbah: boolean;
}) {
  const queryClient = useQueryClient();
  const [f, setF] = useState({
    bank: awal?.bank ?? "",
    nomor: awal?.nomor ?? "",
    atasNama: awal?.atasNama ?? "",
    petunjuk: awal?.petunjuk ?? "",
  });
  const [galat, setGalat] = useState<string | null>(null);
  const [galatField, setGalatField] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  const simpan = useMutation({
    mutationFn: async () => {
      const hasil = rekeningFormSchema.safeParse(f);
      if (!hasil.success) {
        setGalatField(petaGalat(hasil.error));
        throw new Error("Periksa kembali isian yang ditandai.");
      }
      setGalatField({});
      const { error } = await supabase
        .from("konten_situs")
        .upsert({ kunci: "rekening", nilai: hasil.data }, { onConflict: "kunci" });
      if (error) throw error;
    },
    onMutate: () => setGalat(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pembayaran"] });
      toast.success("Rekening disimpan.");
    },
    onError: (e) => setGalat(pesanError(e)),
  });

  return (
    <form
      className="mt-6 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (bisaUbah) simpan.mutate();
      }}
    >
      {!awal ? (
        <FormAlert tone="info">
          Rekening belum diisi. Selama kosong, calon santri yang lolos diminta menghubungi panitia
          sebelum transfer.
        </FormAlert>
      ) : null}
      <fieldset disabled={!bisaUbah || simpan.isPending} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nama bank" htmlFor="bank" error={galatField["bank"]}>
            <TextInput
              id="bank"
              value={f.bank}
              onChange={(e) => set("bank", e.target.value)}
              placeholder="Contoh: Bank Syariah Indonesia"
            />
          </Field>
          <Field label="Nomor rekening" htmlFor="nomor" error={galatField["nomor"]}>
            <TextInput
              id="nomor"
              inputMode="numeric"
              className="tabular-nums"
              value={f.nomor}
              onChange={(e) => set("nomor", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Atas nama" htmlFor="atasNama" error={galatField["atasNama"]}>
          <TextInput
            id="atasNama"
            value={f.atasNama}
            onChange={(e) => set("atasNama", e.target.value)}
          />
        </Field>
        <Field
          label="Petunjuk tambahan (opsional)"
          htmlFor="petunjuk"
          error={galatField["petunjuk"]}
          hint={`${f.petunjuk.length}/300 karakter.`}
        >
          <TextArea
            id="petunjuk"
            rows={2}
            value={f.petunjuk}
            onChange={(e) => set("petunjuk", e.target.value)}
          />
        </Field>
      </fieldset>
      {galat ? <FormAlert>{galat}</FormAlert> : null}
      {bisaUbah ? (
        <Button type="submit" disabled={simpan.isPending}>
          {simpan.isPending ? "Menyimpan…" : "Simpan rekening"}
        </Button>
      ) : null}
    </form>
  );
}

type Baris = { item: string; jumlah: string };

function FormBiaya({ awal, bisaUbah }: { awal: ItemBiaya[]; bisaUbah: boolean }) {
  const queryClient = useQueryClient();
  const [baris, setBaris] = useState<Baris[]>(
    awal.map((b) => ({ item: b.item, jumlah: String(b.jumlah) })),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [galatField, setGalatField] = useState<Record<string, string>>({});

  const angka = (v: string) => (v.trim() === "" ? Number.NaN : Number(v.replace(/[.\s]/g, "")));
  const total = baris.reduce(
    (n, b) => n + (Number.isFinite(angka(b.jumlah)) ? angka(b.jumlah) : 0),
    0,
  );
  const ubah = (i: number, k: keyof Baris, v: string) =>
    setBaris((r) => r.map((b, j) => (j === i ? { ...b, [k]: v } : b)));

  const simpan = useMutation({
    mutationFn: async () => {
      const hasil = biayaFormSchema.safeParse(
        baris.map((b) => ({ item: b.item, jumlah: angka(b.jumlah) })),
      );
      if (!hasil.success) {
        setGalatField(petaGalat(hasil.error));
        throw new Error("Periksa kembali isian yang ditandai.");
      }
      setGalatField({});
      const nilai: ItemBiaya[] = hasil.data.map((b) => ({ item: b.item, jumlah: b.jumlah }));
      const { error } = await supabase
        .from("konten_situs")
        .upsert({ kunci: "biaya", nilai }, { onConflict: "kunci" });
      if (error) throw error;
    },
    onMutate: () => setGalat(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["konten"] });
      toast.success("Biaya disimpan. Halaman Biaya langsung memakai data ini.");
    },
    onError: (e) => setGalat(pesanError(e)),
  });

  return (
    <form
      className="mt-8 space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (bisaUbah) simpan.mutate();
      }}
    >
      {!bisaUbah ? (
        <FormAlert tone="info">
          Anda hanya dapat melihat halaman ini. Perubahan hanya bisa dilakukan panitia.
        </FormAlert>
      ) : null}
      {galatField[""] ? (
        <p role="alert" className="text-sm text-destructive">
          {galatField[""]}
        </p>
      ) : null}

      <fieldset disabled={!bisaUbah || simpan.isPending} className="space-y-3">
        <div className="hidden grid-cols-[1fr_11rem_2.5rem] gap-3 text-sm text-muted-foreground sm:grid">
          <span>Komponen biaya</span>
          <span>Jumlah (Rp)</span>
          <span />
        </div>
        {baris.map((b, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-[1fr_11rem_2.5rem] sm:items-start">
            <div>
              <TextInput
                aria-label={`Komponen biaya ${i + 1}`}
                value={b.item}
                onChange={(e) => ubah(i, "item", e.target.value)}
                aria-invalid={!!galatField[`${i}.item`]}
                placeholder="Contoh: Uang pangkal"
              />
              {galatField[`${i}.item`] ? (
                <p role="alert" className="mt-1 text-sm text-destructive">
                  {galatField[`${i}.item`]}
                </p>
              ) : null}
            </div>
            <div>
              <TextInput
                aria-label={`Jumlah komponen ${i + 1}`}
                inputMode="numeric"
                className="tabular-nums"
                value={b.jumlah}
                onChange={(e) => ubah(i, "jumlah", e.target.value.replace(/[^\d]/g, ""))}
                aria-invalid={!!galatField[`${i}.jumlah`]}
                placeholder="1500000"
              />
              {galatField[`${i}.jumlah`] ? (
                <p role="alert" className="mt-1 text-sm text-destructive">
                  {galatField[`${i}.jumlah`]}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus komponen ${i + 1}`}
              disabled={baris.length <= 1}
              onClick={() => setBaris((r) => r.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={baris.length >= 20}
          onClick={() => setBaris((r) => [...r, { item: "", jumlah: "" }])}
        >
          <Plus /> Tambah komponen
        </Button>
      </fieldset>

      <div className="flex items-baseline justify-between border-t border-border pt-4">
        <span className="font-medium">Total daftar ulang</span>
        <span className="text-xl font-semibold tabular-nums">{rupiah(total)}</span>
      </div>

      {galat ? <FormAlert>{galat}</FormAlert> : null}
      {bisaUbah ? (
        <div className="flex items-center gap-4">
          <Button type="submit" disabled={simpan.isPending}>
            {simpan.isPending ? "Menyimpan…" : "Simpan biaya"}
          </Button>
          <a href="/biaya" target="_blank" rel="noreferrer" className="text-sm link-quiet">
            Lihat halaman Biaya
          </a>
        </div>
      ) : null}
    </form>
  );
}
