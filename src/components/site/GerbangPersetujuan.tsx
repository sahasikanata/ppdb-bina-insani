import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/site/form";
import { supabase } from "@/integrations/supabase/client";
import { pesanError, profilQuery } from "@/lib/akun";
import { TANGGAL_PRIVASI_TAMPIL, VERSI_PRIVASI } from "@/lib/privasi";

/**
 * Ditampilkan menggantikan halaman akun bila calon santri belum menyetujui versi kebijakan privasi
 * yang berlaku (akun lama, atau kebijakan sudah diperbarui).
 */
export function GerbangPersetujuan({ userId, onKeluar }: { userId: string; onKeluar: () => void }) {
  const queryClient = useQueryClient();
  const [setuju, setSetuju] = useState(false);
  const [busy, setBusy] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function lanjut() {
    setBusy(true);
    setGalat(null);
    const { error } = await supabase.rpc("setujui_privasi", { _versi: VERSI_PRIVASI });
    if (error) {
      setBusy(false);
      setGalat(pesanError(error));
      return;
    }
    await queryClient.invalidateQueries({ queryKey: profilQuery(userId).queryKey });
    setBusy(false);
  }

  return (
    <section className="container-page max-w-2xl py-16 md:py-24" aria-labelledby="judul-gerbang">
      <h2 id="judul-gerbang" className="font-display-tight text-3xl md:text-4xl">
        Setujui kebijakan privasi untuk melanjutkan.
      </h2>
      <p className="mt-5 leading-relaxed text-muted-foreground">
        Kami memperbarui Kebijakan Privasi (berlaku sejak {TANGGAL_PRIVASI_TAMPIL}). Baca isinya,
        lalu setujui agar Anda dapat melanjutkan pendaftaran.
      </p>
      <p className="mt-4">
        <Link to="/privasi" target="_blank" rel="noreferrer" className="link-quiet">
          Baca Kebijakan Privasi
        </Link>
      </p>

      <label className="mt-8 flex items-start gap-3 text-sm leading-relaxed">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
          checked={setuju}
          onChange={(e) => setSetuju(e.target.checked)}
        />
        <span>
          Saya telah membaca Kebijakan Privasi dan menyetujui data saya diproses untuk keperluan
          penerimaan santri baru, serta dihubungi lewat WhatsApp dan email. Jika saya berusia di
          bawah 18 tahun, orang tua atau wali saya mengetahui dan menyetujui pendaftaran ini.
        </span>
      </label>

      {galat ? (
        <div className="mt-5">
          <FormAlert>{galat}</FormAlert>
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button type="button" disabled={!setuju || busy} onClick={lanjut}>
          {busy ? "Menyimpan…" : "Setuju dan lanjutkan"}
        </Button>
        <button type="button" onClick={onKeluar} className="text-sm link-quiet">
          Saya tidak setuju, keluar
        </button>
      </div>
    </section>
  );
}
