import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus } from "lucide-react";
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
import { Field, FormAlert, SelectInput, TextArea, TextInput } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import { pesanError } from "@/lib/akun";
import { tanggalPendek } from "@/lib/gelombang";
import {
  beritaAdminQuery,
  beritaFormSchema,
  buatSlug,
  KATEGORI_BERITA,
  petaGalat,
  type BeritaAdmin,
} from "@/lib/konten";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/panitia/berita")({
  component: HalamanBerita,
});

type Isian = {
  slug: string;
  judul: string;
  kategori: (typeof KATEGORI_BERITA)[number];
  tanggal: string;
  ringkas: string;
  isi: string;
  dipublikasikan: boolean;
};
const hariIni = () => new Date().toISOString().slice(0, 10);
const kosong = (): Isian => ({
  slug: "",
  judul: "",
  kategori: "Pengumuman",
  tanggal: hariIni(),
  ringkas: "",
  isi: "",
  dipublikasikan: true,
});
const dariBerita = (b: BeritaAdmin): Isian => ({
  slug: b.slug,
  judul: b.judul,
  kategori: b.kategori as Isian["kategori"],
  tanggal: b.tanggal,
  ringkas: b.ringkas,
  isi: b.isi,
  dipublikasikan: b.dipublikasikan,
});

function HalamanBerita() {
  const { bisaVerifikasi } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const q = useQuery(beritaAdminQuery);
  // null = belum memilih; "baru" = berita baru; selain itu id berita yang sedang disunting.
  const [pilih, setPilih] = useState<string | null>(null);
  const [f, setF] = useState<Isian>(kosong());
  const [slugManual, setSlugManual] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatField, setGalatField] = useState<Record<string, string>>({});
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  const berita = q.data ?? [];
  const sedangMenyunting =
    pilih !== null && pilih !== "baru" ? berita.find((b) => b.id === pilih) : undefined;

  function bukaBaru() {
    setPilih("baru");
    setF(kosong());
    setSlugManual(false);
    setGalat(null);
    setGalatField({});
  }
  function bukaBerita(b: BeritaAdmin) {
    setPilih(b.id);
    setF(dariBerita(b));
    setSlugManual(true);
    setGalat(null);
    setGalatField({});
  }
  const set = <K extends keyof Isian>(k: K, v: Isian[K]) => setF((x) => ({ ...x, [k]: v }));

  const selesai = async (pesan: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["konten"] }),
      queryClient.invalidateQueries({ queryKey: ["panitia", "berita"] }),
    ]);
    toast.success(pesan);
  };
  const terjemah = (e: unknown) =>
    /berita_slug_key|duplicate key/i.test(
      e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? ""),
    )
      ? "Alamat berita ini sudah dipakai berita lain. Ubah alamatnya."
      : pesanError(e);

  const simpan = useMutation({
    mutationFn: async () => {
      const hasil = beritaFormSchema.safeParse(f);
      if (!hasil.success) {
        setGalatField(petaGalat(hasil.error));
        throw new Error("Periksa kembali isian yang ditandai.");
      }
      setGalatField({});
      if (sedangMenyunting) {
        // Alamat (slug) tidak diubah agar tautan lama tetap berlaku.
        const { slug: _slug, ...tanpaSlug } = hasil.data;
        const { error } = await supabase
          .from("berita")
          .update(tanpaSlug)
          .eq("id", sedangMenyunting.id);
        if (error) throw error;
        return "Berita diperbarui.";
      }
      const { data, error } = await supabase
        .from("berita")
        .insert(hasil.data)
        .select("id")
        .single();
      if (error) throw error;
      setPilih(data.id);
      setSlugManual(true);
      return "Berita ditambahkan.";
    },
    onMutate: () => setGalat(null),
    onSuccess: (pesan) => selesai(pesan),
    onError: (e) => setGalat(terjemah(e)),
  });

  const hapus = useMutation({
    mutationFn: async () => {
      if (!sedangMenyunting) return;
      const { error } = await supabase.from("berita").delete().eq("id", sedangMenyunting.id);
      if (error) throw error;
    },
    onSuccess: async () => {
      setKonfirmasiHapus(false);
      setPilih(null);
      await selesai("Berita dihapus.");
    },
    onError: (e) => {
      setKonfirmasiHapus(false);
      setGalat(terjemah(e));
    },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Berita</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pengumuman dan kabar yang tampil di beranda dan halaman Berita.
          </p>
        </div>
        {bisaVerifikasi ? (
          <Button onClick={bukaBaru}>
            <Plus /> Berita baru
          </Button>
        ) : null}
      </div>

      {!bisaVerifikasi ? (
        <div className="mt-6">
          <FormAlert tone="info">
            Anda hanya dapat melihat halaman ini. Perubahan hanya bisa dilakukan panitia.
          </FormAlert>
        </div>
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <section aria-label="Daftar berita" className="lg:col-span-5">
          {q.isPending ? (
            <p className="text-sm text-muted-foreground">Memuat…</p>
          ) : q.isError ? (
            <FormAlert>{pesanError(q.error)}</FormAlert>
          ) : berita.length === 0 ? (
            <p className="border-y border-border py-12 text-center text-sm text-muted-foreground">
              Belum ada berita.{" "}
              {bisaVerifikasi ? "Klik Berita baru untuk menulis yang pertama." : ""}
            </p>
          ) : (
            <ul className="border-t border-border">
              {berita.map((b) => (
                <li key={b.id} className="border-b border-border">
                  <button
                    type="button"
                    onClick={() => bukaBerita(b)}
                    className={cn(
                      "block w-full px-3 py-3 text-left hover:bg-card",
                      pilih === b.id && "bg-card",
                    )}
                    aria-current={pilih === b.id}
                  >
                    <span className="block text-sm text-muted-foreground tabular-nums">
                      {tanggalPendek(b.tanggal)}, {b.kategori}
                      {!b.dipublikasikan ? (
                        <span className="ml-2 rounded-sm border border-border px-1.5 py-0.5 text-xs">
                          Draf
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block font-medium leading-snug">{b.judul}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Penyunting berita" className="lg:col-span-7">
          {pilih === null ? (
            <p className="rounded-sm border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Pilih berita di daftar untuk menyunting
              {bisaVerifikasi ? ", atau buat berita baru." : "."}
            </p>
          ) : (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (bisaVerifikasi) simpan.mutate();
              }}
            >
              <fieldset disabled={!bisaVerifikasi || simpan.isPending} className="space-y-5">
                <Field label="Judul" htmlFor="judul" error={galatField["judul"]}>
                  <TextInput
                    id="judul"
                    value={f.judul}
                    onChange={(e) => {
                      const judul = e.target.value;
                      setF((x) => ({
                        ...x,
                        judul,
                        slug: slugManual || sedangMenyunting ? x.slug : buatSlug(judul),
                      }));
                    }}
                    aria-invalid={!!galatField["judul"]}
                  />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Kategori" htmlFor="kategori" error={galatField["kategori"]}>
                    <SelectInput
                      id="kategori"
                      value={f.kategori}
                      onChange={(e) => set("kategori", e.target.value as Isian["kategori"])}
                    >
                      {KATEGORI_BERITA.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Field label="Tanggal" htmlFor="tanggal" error={galatField["tanggal"]}>
                    <TextInput
                      id="tanggal"
                      type="date"
                      value={f.tanggal}
                      onChange={(e) => set("tanggal", e.target.value)}
                    />
                  </Field>
                </div>
                <Field
                  label="Alamat berita"
                  htmlFor="slug"
                  error={galatField["slug"]}
                  hint={
                    sedangMenyunting
                      ? "Tidak bisa diubah setelah disimpan, supaya tautan lama tetap berlaku."
                      : "Terisi otomatis dari judul. Hanya huruf kecil, angka, dan tanda hubung."
                  }
                >
                  <TextInput
                    id="slug"
                    value={f.slug}
                    readOnly={!!sedangMenyunting}
                    onChange={(e) => {
                      setSlugManual(true);
                      set("slug", e.target.value);
                    }}
                    aria-invalid={!!galatField["slug"]}
                  />
                </Field>
                <Field
                  label="Ringkasan"
                  htmlFor="ringkas"
                  error={galatField["ringkas"]}
                  hint={`${f.ringkas.length}/400 karakter. Tampil di daftar berita.`}
                >
                  <TextArea
                    id="ringkas"
                    rows={2}
                    value={f.ringkas}
                    onChange={(e) => set("ringkas", e.target.value)}
                    aria-invalid={!!galatField["ringkas"]}
                  />
                </Field>
                <Field
                  label="Isi berita"
                  htmlFor="isi"
                  error={galatField["isi"]}
                  hint="Pisahkan paragraf dengan satu baris kosong."
                >
                  <TextArea
                    id="isi"
                    rows={10}
                    value={f.isi}
                    onChange={(e) => set("isi", e.target.value)}
                    aria-invalid={!!galatField["isi"]}
                  />
                </Field>
                <label className="flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-[var(--primary)]"
                    checked={f.dipublikasikan}
                    onChange={(e) => set("dipublikasikan", e.target.checked)}
                  />
                  <span>
                    <span className="font-medium">Tampilkan di situs</span>
                    <span className="block text-muted-foreground">
                      Hilangkan centang untuk menyimpan sebagai draf yang belum terlihat publik.
                    </span>
                  </span>
                </label>
              </fieldset>

              {galat ? <FormAlert>{galat}</FormAlert> : null}
              {bisaVerifikasi ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" disabled={simpan.isPending}>
                    {simpan.isPending
                      ? "Menyimpan…"
                      : sedangMenyunting
                        ? "Simpan perubahan"
                        : "Terbitkan berita"}
                  </Button>
                  {sedangMenyunting ? (
                    <>
                      {sedangMenyunting.dipublikasikan ? (
                        <a
                          href={`/berita/${sedangMenyunting.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm link-quiet"
                        >
                          Lihat di situs
                        </a>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        className="ml-auto text-destructive"
                        onClick={() => setKonfirmasiHapus(true)}
                      >
                        Hapus berita
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </form>
          )}
        </section>
      </div>

      <AlertDialog open={konfirmasiHapus} onOpenChange={setKonfirmasiHapus}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus berita ini?</AlertDialogTitle>
            <AlertDialogDescription>
              “{sedangMenyunting?.judul}” akan hilang dari situs dan tidak bisa dikembalikan. Untuk
              menyembunyikan sementara, simpan sebagai draf saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                hapus.mutate();
              }}
              disabled={hapus.isPending}
            >
              {hapus.isPending ? "Menghapus…" : "Ya, hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
