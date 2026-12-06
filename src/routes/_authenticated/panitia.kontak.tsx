import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FormAlert, TextInput } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import { pesanError } from "@/lib/akun";
import { INSTAGRAM_BAWAAN, bersihkanInstagram, kontakFormSchema, kontenQuery, nomorUntukTampil, petaGalat, type Kontak } from "@/lib/konten";
import { normalisasiNomorHp, tampilNomorHp } from "@/lib/pendaftaran-rules";

export const Route = createFileRoute("/_authenticated/panitia/kontak")({
  component: HalamanKontak,
});

function HalamanKontak() {
  const { bisaVerifikasi } = Route.useRouteContext();
  const q = useQuery(kontenQuery);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">Kontak</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Alamat, jam layanan, dan nomor WhatsApp yang tampil di header, footer, dan halaman Kontak.
      </p>
      {q.isPending ? (
        <p className="mt-8 text-sm text-muted-foreground">Memuat…</p>
      ) : q.data ? (
        <FormKontak awal={q.data.kontak} bisaUbah={bisaVerifikasi} />
      ) : null}
    </div>
  );
}

type Baris = { nama: string; peran: string; nomor: string };

function FormKontak({ awal, bisaUbah }: { awal: Kontak; bisaUbah: boolean }) {
  const queryClient = useQueryClient();
  const [alamat, setAlamat] = useState(awal.alamat);
  const [email, setEmail] = useState(awal.email);
  const [jamLayanan, setJamLayanan] = useState(awal.jamLayanan);
  const [instagram, setInstagram] = useState(awal.instagram ? `@${awal.instagram}` : awal.instagram === undefined ? `@${INSTAGRAM_BAWAAN}` : "");
  const [panitia, setPanitia] = useState<Baris[]>(
    awal.panitia.map((p) => ({ nama: p.nama, peran: p.peran, nomor: tampilNomorHp(p.wa) })),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [galatField, setGalatField] = useState<Record<string, string>>({});

  const ubahBaris = (i: number, k: keyof Baris, v: string) =>
    setPanitia((r) => r.map((b, j) => (j === i ? { ...b, [k]: v } : b)));

  const simpan = useMutation({
    mutationFn: async () => {
      const hasil = kontakFormSchema.safeParse({ alamat, email, jamLayanan, instagram, panitia });
      if (!hasil.success) {
        setGalatField(petaGalat(hasil.error));
        throw new Error("Periksa kembali isian yang ditandai.");
      }
      setGalatField({});
      const nilai: Kontak = {
        alamat: hasil.data.alamat,
        email: hasil.data.email,
        jamLayanan: hasil.data.jamLayanan,
        instagram: hasil.data.instagram ? (bersihkanInstagram(hasil.data.instagram) ?? "") : "",
        panitia: hasil.data.panitia.map((p) => {
          const wa = normalisasiNomorHp(p.nomor) as string;
          return { nama: p.nama, peran: p.peran, wa, tampil: nomorUntukTampil(wa) };
        }),
      };
      const { error } = await supabase.from("konten_situs").upsert({ kunci: "kontak", nilai }, { onConflict: "kunci" });
      if (error) throw error;
    },
    onMutate: () => setGalat(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["konten"] });
      toast.success("Kontak disimpan. Halaman publik langsung memakai data ini.");
    },
    onError: (e) => setGalat(pesanError(e)),
  });

  return (
    <form
      className="mt-8 space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        if (bisaUbah) simpan.mutate();
      }}
    >
      {!bisaUbah ? <FormAlert tone="info">Anda hanya dapat melihat halaman ini. Perubahan hanya bisa dilakukan panitia.</FormAlert> : null}
      <fieldset disabled={!bisaUbah || simpan.isPending} className="space-y-8">
        <section className="space-y-5">
          <h2 className="text-base font-semibold">Sekretariat</h2>
          <Field label="Alamat" htmlFor="alamat" error={galatField["alamat"]}>
            <TextInput id="alamat" value={alamat} onChange={(e) => setAlamat(e.target.value)} aria-invalid={!!galatField["alamat"]} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Email" htmlFor="email" error={galatField["email"]}>
              <TextInput id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!galatField["email"]} />
            </Field>
            <Field label="Jam layanan" htmlFor="jam" error={galatField["jamLayanan"]}>
              <TextInput id="jam" value={jamLayanan} onChange={(e) => setJamLayanan(e.target.value)} aria-invalid={!!galatField["jamLayanan"]} />
            </Field>
          </div>
          <Field label="Instagram" htmlFor="instagram" error={galatField["instagram"]} hint="Contoh: @pp_binainsani. Kosongkan bila tidak ingin ditampilkan.">
            <TextInput id="instagram" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@nama_pengguna" aria-invalid={!!galatField["instagram"]} />
          </Field>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold">WhatsApp panitia</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={panitia.length >= 6}
              onClick={() => setPanitia((r) => [...r, { nama: "", peran: "", nomor: "" }])}
            >
              <Plus /> Tambah petugas
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">Nomor pertama dipakai di bilah atas dan tombol "Tanya panitia" di beranda.</p>
          {galatField["panitia"] ? <p role="alert" className="text-sm text-destructive">{galatField["panitia"]}</p> : null}
          <ul className="space-y-4">
            {panitia.map((b, i) => (
              <li key={i} className="grid gap-4 rounded-sm border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-start">
                <Field label="Nama" htmlFor={`nama-${i}`} error={galatField[`panitia.${i}.nama`]}>
                  <TextInput id={`nama-${i}`} value={b.nama} onChange={(e) => ubahBaris(i, "nama", e.target.value)} />
                </Field>
                <Field label="Peran" htmlFor={`peran-${i}`} error={galatField[`panitia.${i}.peran`]}>
                  <TextInput id={`peran-${i}`} value={b.peran} onChange={(e) => ubahBaris(i, "peran", e.target.value)} />
                </Field>
                <Field label="Nomor WhatsApp" htmlFor={`nomor-${i}`} error={galatField[`panitia.${i}.nomor`]}>
                  <TextInput id={`nomor-${i}`} inputMode="tel" value={b.nomor} onChange={(e) => ubahBaris(i, "nomor", e.target.value)} placeholder="0812 3456 7890" />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:mt-7"
                  aria-label={`Hapus petugas ${i + 1}`}
                  disabled={panitia.length <= 1}
                  onClick={() => setPanitia((r) => r.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </fieldset>

      {galat ? <FormAlert>{galat}</FormAlert> : null}
      {bisaUbah ? (
        <div className="flex items-center gap-4">
          <Button type="submit" disabled={simpan.isPending}>
            {simpan.isPending ? "Menyimpan…" : "Simpan kontak"}
          </Button>
          <a href="/kontak" target="_blank" rel="noreferrer" className="text-sm link-quiet">
            Lihat halaman Kontak
          </a>
        </div>
      ) : null}
    </form>
  );
}
