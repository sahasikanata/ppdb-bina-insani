-- Tahap 1: panitia dapat melanjutkan pendaftar Terverifikasi ke tahap daftar ulang (status 'diterima').
-- Tanda tangan fungsi TIDAK berubah, jadi tipe TypeScript tidak perlu diperbarui.

CREATE OR REPLACE FUNCTION public.verifikasi_pendaftaran(_id uuid, _status public.status_pendaftaran, _catatan text)
RETURNS public.pendaftaran LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p public.pendaftaran;
  c text := nullif(btrim(coalesce(_catatan, '')), '');
  terbuka integer;
  sebelum public.status_pendaftaran;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin')) THEN
    RAISE EXCEPTION 'Hanya panitia yang dapat memverifikasi pendaftaran.';
  END IF;
  IF _status NOT IN ('terverifikasi', 'perlu_perbaikan', 'diterima') THEN
    RAISE EXCEPTION 'Keputusan verifikasi tidak valid.';
  END IF;

  SELECT * INTO p FROM public.pendaftaran WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pendaftaran tidak ditemukan.'; END IF;

  IF _status = 'diterima' THEN
    -- Lanjut ke daftar ulang: hanya dari Terverifikasi.
    IF p.status <> 'terverifikasi' THEN
      RAISE EXCEPTION 'Hanya pendaftar yang sudah terverifikasi yang dapat dilanjutkan ke daftar ulang.';
    END IF;
  ELSE
    IF p.status NOT IN ('menunggu_verifikasi', 'terverifikasi') THEN
      RAISE EXCEPTION 'Pendaftaran ini tidak sedang menunggu verifikasi.';
    END IF;
    IF p.status = _status THEN
      RAISE EXCEPTION 'Pendaftaran ini sudah terverifikasi.';
    END IF;
  END IF;

  IF c IS NOT NULL AND length(c) > 2000 THEN
    RAISE EXCEPTION 'Catatan terlalu panjang (maksimal 2000 karakter).';
  END IF;

  IF _status = 'perlu_perbaikan' AND (c IS NULL OR length(c) < 10) THEN
    RAISE EXCEPTION 'Tulis catatan perbaikan (minimal 10 karakter) agar pendaftar tahu apa yang harus diperbaiki.';
  END IF;

  IF _status = 'terverifikasi' THEN
    SELECT count(*) INTO terbuka FROM public.temuan_berkas t
      WHERE t.pendaftaran_id = p.id AND t.keputusan IN ('menunggu', 'dikonfirmasi');
    IF terbuka > 0 THEN
      RAISE EXCEPTION 'Masih ada % temuan berkas yang belum selesai. Abaikan temuan yang keliru, atau minta perbaikan.', terbuka;
    END IF;
  END IF;

  sebelum := p.status;
  PERFORM set_config('ppdb.internal', 'on', true);
  UPDATE public.pendaftaran
     SET status = _status,
         catatan_panitia = CASE WHEN _status = 'perlu_perbaikan' THEN c ELSE NULL END
   WHERE id = p.id
   RETURNING * INTO p;
  PERFORM set_config('ppdb.internal', 'off', true);

  INSERT INTO public.riwayat_verifikasi (pendaftaran_id, status_sebelum, status_baru, catatan, oleh)
  VALUES (p.id, sebelum, _status, c, auth.uid());
  RETURN p;
END;
$$;
REVOKE ALL ON FUNCTION public.verifikasi_pendaftaran(uuid, public.status_pendaftaran, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verifikasi_pendaftaran(uuid, public.status_pendaftaran, text) TO authenticated;
