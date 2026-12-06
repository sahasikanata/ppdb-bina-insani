import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { waLink } from "@/data/ppdb";
import { kontenQuery } from "@/lib/konten";
import { TANGGAL_PRIVASI_TAMPIL } from "@/lib/privasi";

export const Route = createFileRoute("/privasi")({
  head: () => ({
    meta: [
      { title: "Kebijakan Privasi — PPDB Bina Insani Semarang" },
      {
        name: "description",
        content:
          "Data apa yang kami kumpulkan dari calon santri, untuk apa, siapa yang dapat mengaksesnya, dan hak Anda atas data tersebut.",
      },
      { property: "og:title", content: "Kebijakan Privasi — PPDB Bina Insani Semarang" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Privasi,
});

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{judul}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-foreground/90">{children}</div>
    </section>
  );
}

function Daftar({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-6 marker:text-muted-foreground">{children}</ul>;
}

function Privasi() {
  const { data } = useSuspenseQuery(kontenQuery);
  const kontak = data.kontak;
  const utama = kontak.panitia[0];

  return (
    <article className="container-page max-w-3xl py-16 md:py-24">
      <h1 className="font-display-tight text-4xl md:text-5xl">Kebijakan privasi</h1>
      <p className="mt-4 text-muted-foreground">Berlaku sejak {TANGGAL_PRIVASI_TAMPIL}.</p>
      <p className="mt-8 text-lg leading-relaxed">
        Pendaftaran santri baru berarti Anda menitipkan data pribadi kepada kami, termasuk data yang
        sensitif seperti NIK dan dokumen identitas. Halaman ini menjelaskan apa yang kami lakukan
        dengan data itu, dengan bahasa yang sederhana.
      </p>

      <Bagian judul="Siapa yang mengelola data Anda">
        <p>
          Pengelola data adalah Pondok Pesantren Bina Insani Semarang, melalui panitia penerimaan
          santri baru (PPDB). Alamat sekretariat: {kontak.alamat}.
        </p>
      </Bagian>

      <Bagian judul="Data yang kami kumpulkan">
        <Daftar>
          <li>
            <strong className="font-medium">Data akun:</strong> nama lengkap, alamat email, nomor
            WhatsApp, dan kata sandi. Kata sandi disimpan dalam bentuk terenkripsi sehingga tidak
            dapat kami baca.
          </li>
          <li>
            <strong className="font-medium">Data formulir pendaftaran:</strong> NIK, tempat dan
            tanggal lahir, jenis kelamin, alamat, kampus, program studi, semester, NIM, serta nama,
            hubungan, telepon, dan alamat wali.
          </li>
          <li>
            <strong className="font-medium">Berkas yang Anda unggah:</strong> foto atau pindaian
            KTP, kartu tanda mahasiswa atau surat keterangan kuliah, pas foto, kartu keluarga, dan
            sertifikat bila ada.
          </li>
          <li>
            <strong className="font-medium">Data pembayaran:</strong> bukti transfer daftar ulang
            beserta catatan yang Anda tulis.
          </li>
          <li>
            <strong className="font-medium">Riwayat proses:</strong> status pendaftaran, catatan
            panitia, dan pesan WhatsApp yang kami kirim kepada Anda.
          </li>
          <li>
            <strong className="font-medium">Data teknis:</strong> penyedia layanan teknis kami dapat
            mencatat hal seperti alamat IP dan jenis peramban untuk keperluan keamanan.
          </li>
        </Daftar>
      </Bagian>

      <Bagian judul="Untuk apa data digunakan">
        <Daftar>
          <li>Memeriksa kelengkapan dan keabsahan pendaftaran Anda.</li>
          <li>Menyelenggarakan seleksi, daftar ulang, dan pembayaran.</li>
          <li>
            Menghubungi Anda lewat WhatsApp dan email tentang perkembangan pendaftaran, misalnya
            hasil verifikasi atau permintaan perbaikan.
          </li>
          <li>Mengelola administrasi santri bila Anda diterima.</li>
          <li>Menjaga keamanan sistem dan mencegah penyalahgunaan.</li>
        </Daftar>
        <p>Data Anda tidak kami jual, dan tidak kami gunakan untuk iklan.</p>
      </Bagian>

      <Bagian judul="Dasar pemrosesan: persetujuan Anda">
        <p>
          Kami memproses data Anda berdasarkan persetujuan yang Anda berikan saat membuat akun. Bila
          calon santri berusia di bawah 18 tahun, pendaftaran ini harus diketahui dan disetujui
          orang tua atau walinya.
        </p>
      </Bagian>

      <Bagian judul="Siapa yang dapat melihat data Anda">
        <Daftar>
          <li>
            <strong className="font-medium">Panitia PPDB</strong> dapat melihat dan memproses data
            serta berkas Anda untuk keperluan verifikasi, seleksi, dan pembayaran.
          </li>
          <li>
            <strong className="font-medium">Pimpinan pondok</strong> dapat melihat data pendaftar
            untuk keperluan pengawasan.
          </li>
          <li>
            <strong className="font-medium">Anda sendiri</strong> dapat melihat dan, selama
            pendaftaran masih dapat diubah, memperbaiki data Anda lewat akun.
          </li>
        </Daftar>
        <p>Calon santri lain tidak dapat melihat data Anda.</p>
      </Bagian>

      <Bagian judul="Pihak ketiga yang membantu kami">
        <p>
          Untuk menjalankan layanan ini kami memakai penyedia teknologi yang memproses data atas
          nama kami:
        </p>
        <Daftar>
          <li>
            <strong className="font-medium">
              Penyedia basis data, autentikasi, dan penyimpanan berkas
            </strong>{" "}
            (Supabase). Data dan berkas Anda disimpan di sana, pada penyimpanan privat. Berkas hanya
            dibuka panitia lewat tautan sementara.
          </li>
          <li>
            <strong className="font-medium">Penyedia pengiriman WhatsApp</strong> (Fonnte). Nomor
            WhatsApp Anda dan isi pesan notifikasi diteruskan kepada penyedia ini agar pesan dapat
            terkirim.
          </li>
        </Daftar>
        <p>
          Server penyedia tersebut dapat berada di luar Indonesia. Kami tidak membagikan data Anda
          kepada pihak lain di luar keperluan di atas, kecuali bila diwajibkan oleh hukum.
        </p>
      </Bagian>

      <Bagian judul="Berapa lama data disimpan">
        <p>
          Data disimpan selama diperlukan untuk proses penerimaan santri dan administrasi pondok.
          Anda dapat meminta penghapusan data kapan pun (lihat bagian berikut), dengan catatan
          sebagian data mungkin perlu kami simpan bila diwajibkan hukum atau diperlukan untuk
          administrasi santri yang sudah diterima.
        </p>
      </Bagian>

      <Bagian judul="Keamanan">
        <p>
          Akses ke data dibatasi menurut peran: calon santri hanya dapat membuka datanya sendiri,
          dan hanya panitia yang dapat memeriksa berkas. Berkas disimpan pada penyimpanan privat.
          Tidak ada sistem yang sepenuhnya kebal, tetapi kami berusaha menjaga data Anda dengan
          wajar dan akan memberi tahu Anda bila terjadi kebocoran yang berdampak pada data Anda.
        </p>
      </Bagian>

      <Bagian judul="Hak Anda">
        <p>Anda berhak untuk:</p>
        <Daftar>
          <li>mengetahui dan meminta salinan data pribadi Anda yang kami simpan;</li>
          <li>meminta perbaikan data yang keliru;</li>
          <li>meminta penghapusan data Anda;</li>
          <li>menarik persetujuan, yang berarti pendaftaran Anda tidak dapat dilanjutkan; dan</li>
          <li>mengajukan keberatan atau pertanyaan tentang cara kami mengelola data Anda.</li>
        </Daftar>
        <p>
          Ajukan permintaan lewat kontak di bawah. Kami akan menanggapi dalam waktu yang wajar, dan
          mungkin meminta Anda membuktikan identitas lebih dulu demi keamanan data Anda.
        </p>
      </Bagian>

      <Bagian judul="Perubahan kebijakan">
        <p>
          Bila kebijakan ini berubah secara berarti, versi baru ditampilkan di halaman ini dan Anda
          akan diminta menyetujuinya kembali saat masuk ke akun.
        </p>
      </Bagian>

      <Bagian judul="Hubungi kami">
        <p>
          Pertanyaan atau permintaan terkait data pribadi dapat disampaikan lewat email{" "}
          <a href={`mailto:${kontak.email}`} className="link-quiet">
            {kontak.email}
          </a>
          {utama ? (
            <>
              {" "}
              atau WhatsApp{" "}
              <a href={waLink(utama.wa)} target="_blank" rel="noreferrer" className="link-quiet">
                {utama.tampil}
              </a>
            </>
          ) : null}
          . Jam layanan: {kontak.jamLayanan}.
        </p>
        <p>
          <Link to="/kontak" className="link-quiet">
            Lihat halaman Kontak
          </Link>
        </p>
      </Bagian>
    </article>
  );
}
