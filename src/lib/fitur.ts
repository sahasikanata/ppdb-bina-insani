/**
 * Pemeriksaan berkas dengan AI hanya tampil bila diaktifkan.
 * Aktifkan dengan VITE_AI_PEMERIKSAAN="true" di .env, dan pastikan penyedia AI sudah disiapkan
 * (lihat ai-gateway.server.ts). Selama mati, verifikasi berjalan manual sepenuhnya.
 */
export const AI_AKTIF = import.meta.env["VITE_AI_PEMERIKSAAN"] === "true";
