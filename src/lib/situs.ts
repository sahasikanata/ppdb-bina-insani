/**
 * Alamat situs untuk tautan absolut (mis. gambar pratinjau WhatsApp). Isi VITE_SITE_URL di .env
 * dengan alamat resmi situs, tanpa garis miring akhir. Bila kosong, dipakai alamat relatif.
 */
const dasar = ((import.meta.env["VITE_SITE_URL"] as string | undefined) ?? "").replace(/\/+$/, "");
export const urlAbsolut = (path: string) => `${dasar}${path}`;
