import { createFileRoute, redirect } from "@tanstack/react-router";
import { PanitiaShell } from "@/components/panitia/PanitiaShell";
import { supabase } from "@/integrations/supabase/client";
import { peranQuery, isStaff, bisaMemverifikasi } from "@/lib/panitia";

export const Route = createFileRoute("/_authenticated/panitia")({
  // Sesi login hanya ada di browser, jadi panel tidak dirender di server.
  ssr: false,
  beforeLoad: async ({ context }) => {
    // Tidak bergantung pada urutan pemuatan rute induk: ambil pengguna sendiri bila belum ada.
    const user = context.user ?? (await supabase.auth.getUser()).data.user;
    if (!user) throw redirect({ to: "/masuk", search: { redirect: "/panitia" } });
    const peran = await context.queryClient.ensureQueryData(peranQuery(user.id));
    if (!isStaff(peran)) throw redirect({ to: "/akun" });
    return { user, peran, bisaVerifikasi: bisaMemverifikasi(peran) };
  },
  head: () => ({
    meta: [
      { title: "Panel Panitia — PPDB Bina Insani" },
      { name: "description", content: "Kelola pendaftaran dan berkas calon santri Bina Insani." },
      { property: "og:title", content: "Panel Panitia — PPDB Bina Insani" },
      { property: "og:description", content: "Panel kerja panitia PPDB Bina Insani." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PanitiaLayout,
});

function PanitiaLayout() {
  const { bisaVerifikasi } = Route.useRouteContext();
  return <PanitiaShell bisaVerifikasi={bisaVerifikasi} />;
}
