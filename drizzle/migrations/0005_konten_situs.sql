-- Tahap 1c: konten situs yang dikelola panitia (kontak, biaya daftar ulang, berita).
-- Publik boleh membaca; hanya panitia/super_admin yang boleh menulis.

-- ---------- Pengaturan tunggal: kontak & biaya ----------
CREATE TABLE IF NOT EXISTS public.konten_situs (
  kunci text PRIMARY KEY,
  nilai jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT konten_situs_bentuk CHECK (
    (kunci = 'kontak' AND jsonb_typeof(nilai) = 'object')
    OR (kunci = 'biaya' AND jsonb_typeof(nilai) = 'array')
  ),
  CONSTRAINT konten_situs_ukuran CHECK (pg_column_size(nilai) < 20000)
);
ALTER TABLE public.konten_situs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.konten_situs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.konten_situs TO anon, authenticated;
GRANT INSERT, UPDATE ON public.konten_situs TO authenticated;

CREATE POLICY "Publik membaca konten situs" ON public.konten_situs
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Panitia menambah konten situs" ON public.konten_situs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Panitia mengubah konten situs" ON public.konten_situs
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));

-- ---------- Berita ----------
CREATE TABLE IF NOT EXISTS public.berita (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  judul text NOT NULL,
  ringkas text NOT NULL,
  isi text NOT NULL,                       -- paragraf dipisah baris kosong
  kategori text NOT NULL,
  tanggal date NOT NULL DEFAULT current_date,
  dipublikasikan boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT berita_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug) <= 100),
  CONSTRAINT berita_judul_panjang CHECK (length(btrim(judul)) BETWEEN 3 AND 200),
  CONSTRAINT berita_ringkas_panjang CHECK (length(btrim(ringkas)) BETWEEN 1 AND 400),
  CONSTRAINT berita_isi_panjang CHECK (length(btrim(isi)) BETWEEN 1 AND 20000),
  CONSTRAINT berita_kategori CHECK (kategori IN ('Pengumuman', 'Berita', 'Panduan'))
);
ALTER TABLE public.berita ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.berita FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.berita TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.berita TO authenticated;

CREATE POLICY "Publik membaca berita terbit" ON public.berita
  FOR SELECT TO anon, authenticated USING (dipublikasikan);
CREATE POLICY "Panitia membaca semua berita" ON public.berita
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Panitia menambah berita" ON public.berita
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Panitia mengubah berita" ON public.berita
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Panitia menghapus berita" ON public.berita
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'panitia') OR public.has_role(auth.uid(), 'super_admin'));

-- ---------- Penanda waktu & penyunting ----------
CREATE OR REPLACE FUNCTION public.konten_catat_perubahan()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;
CREATE TRIGGER konten_situs_catat BEFORE INSERT OR UPDATE ON public.konten_situs
  FOR EACH ROW EXECUTE FUNCTION public.konten_catat_perubahan();
CREATE TRIGGER berita_catat BEFORE INSERT OR UPDATE ON public.berita
  FOR EACH ROW EXECUTE FUNCTION public.konten_catat_perubahan();

-- ---------- Isi awal (CONTOH, ganti lewat panel panitia) ----------
INSERT INTO public.konten_situs (kunci, nilai) VALUES
 ('kontak', '{
    "alamat": "Jl. Bina Insani No. 12, Ngaliyan, Kota Semarang, Jawa Tengah 50275",
    "email": "ppdb@binainsani-semarang.sch.id",
    "jamLayanan": "Senin–Sabtu, 08.00–15.00 WIB",
    "panitia": [
      {"nama": "Ust. Ahmad Fauzi", "peran": "Sekretariat PPDB (putra)", "wa": "6281200000001", "tampil": "0812-0000-0001"},
      {"nama": "Ustz. Nur Azizah", "peran": "Sekretariat PPDB (putri)", "wa": "6281200000002", "tampil": "0812-0000-0002"}
    ]
  }'::jsonb),
 ('biaya', '[
    {"item": "Uang pangkal (sekali bayar)", "jumlah": 1500000},
    {"item": "Syahriah bulan pertama", "jumlah": 450000},
    {"item": "Kitab & modul diniyah semester ganjil", "jumlah": 300000},
    {"item": "Kasur, lemari, dan perlengkapan kamar", "jumlah": 250000}
  ]'::jsonb)
ON CONFLICT (kunci) DO NOTHING;

INSERT INTO public.berita (slug, tanggal, kategori, judul, ringkas, isi) VALUES
 ('pendaftaran-gelombang-1-dibuka', '2026-11-01', 'Pengumuman',
  'Pendaftaran Gelombang I (Semester Ganjil) resmi dibuka',
  'Kuota 50 santri. Pendaftaran, unggah berkas, dan seleksi tidak dipungut biaya.',
  E'Pondok Pesantren Bina Insani Semarang membuka Penerimaan Santri Baru Gelombang I (Semester Ganjil) tahun ajaran 2027/2028 mulai 1 November 2026 hingga 30 April 2027.\n\nPendaftaran terbuka bagi mahasiswa aktif dari perguruan tinggi mana pun di Semarang.\n\nBiaya hanya dibayarkan oleh calon santri yang lolos seleksi, pada tahap daftar ulang, melalui transfer bank.'),
 ('panduan-unggah-berkas', '2026-11-04', 'Panduan',
  'Supaya berkas tidak ditolak: ukuran, format, dan cara memindai',
  'Gunakan PDF atau JPG di bawah 2 MB. Pastikan seluruh tepi dokumen terlihat dan tulisan terbaca.',
  E'Permintaan perbaikan paling sering disebabkan foto dokumen yang terpotong atau buram. Letakkan dokumen di permukaan polos dengan cahaya cukup, lalu foto tegak lurus.\n\nGunakan format PDF atau JPG dengan ukuran maksimal 2 MB. Sistem akan menolak berkas di luar ketentuan ini secara otomatis.\n\nJika diminta perbaikan, baca catatan panitia di halaman status, ganti berkasnya, lalu kirim ulang.')
ON CONFLICT (slug) DO NOTHING;
