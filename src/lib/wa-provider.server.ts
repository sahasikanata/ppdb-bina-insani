/**
 * Lapisan pengirim WhatsApp. Penyedia dipilih lewat variabel lingkungan sehingga bisa diganti
 * tanpa mengubah bagian lain aplikasi.
 *
 *   WA_PROVIDER   = "fonnte" | "nonaktif"   (bawaan: "fonnte" bila FONNTE_TOKEN terisi, selain itu "nonaktif")
 *   FONNTE_TOKEN  = token perangkat dari dasbor Fonnte (rahasia, hanya di server)
 *
 * Untuk penyedia lain (mis. WhatsApp Business API resmi) tambahkan satu fungsi dan satu cabang di bawah.
 */
export type HasilKirim = { ok: true } | { ok: false; galat: string; dilewati?: boolean };

const TIMEOUT_MS = 15_000;

function terjemahkanGalatFonnte(reason: string) {
  const r = reason.toLowerCase();
  if (r.includes("token invalid")) return "Token Fonnte tidak valid. Periksa FONNTE_TOKEN.";
  if (r.includes("device disconnected"))
    return "Perangkat WhatsApp di Fonnte belum terhubung. Hubungkan dulu lewat dasbor Fonnte.";
  if (r.includes("target invalid")) return "Nomor tujuan tidak valid.";
  if (r.includes("target required")) return "Nomor tujuan kosong.";
  return `Fonnte menolak pesan: ${reason}`;
}

async function kirimFonnte(nomor62: string, pesan: string): Promise<HasilKirim> {
  const token = process.env["FONNTE_TOKEN"];
  if (!token) return { ok: false, dilewati: true, galat: "FONNTE_TOKEN belum diisi." };

  const form = new FormData();
  form.set("target", "0" + nomor62.slice(2)); // 628xx → 08xx, dipadukan dengan countryCode
  form.set("message", pesan);
  form.set("countryCode", "62");

  const kendali = new AbortController();
  const timer = setTimeout(() => kendali.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: token }, // token langsung, tanpa "Bearer"
      body: form,
      signal: kendali.signal,
    });
    const json = (await res.json().catch(() => null)) as {
      status?: boolean;
      reason?: string;
    } | null;
    if (res.ok && json?.status === true) return { ok: true };
    return { ok: false, galat: terjemahkanGalatFonnte(json?.reason ?? `HTTP ${res.status}`) };
  } catch (e) {
    const timeout = e instanceof Error && e.name === "AbortError";
    return {
      ok: false,
      galat: timeout ? "Fonnte tidak merespons (waktu habis)." : "Tidak dapat menghubungi Fonnte.",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function kirimWhatsApp(nomor62: string, pesan: string): Promise<HasilKirim> {
  const provider = (
    process.env["WA_PROVIDER"] ?? (process.env["FONNTE_TOKEN"] ? "fonnte" : "nonaktif")
  ).toLowerCase();
  if (provider === "fonnte") return kirimFonnte(nomor62, pesan);
  return { ok: false, dilewati: true, galat: "Pengiriman otomatis belum diaktifkan." };
}
