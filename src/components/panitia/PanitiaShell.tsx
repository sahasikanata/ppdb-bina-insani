import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { Banknote, CreditCard, ExternalLink, LogOut, Newspaper, Phone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * Kerangka khusus panel panitia. Sengaja terpisah dari header/footer situs publik:
 * panitia bekerja di sini seharian, jadi tampilannya padat dan hanya memuat yang dibutuhkan.
 */
export function PanitiaShell({ bisaVerifikasi }: { bisaVerifikasi: boolean }) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const path = useRouterState({ select: (r) => r.location.pathname });

  async function keluar() {
    // Buang data pendaftar dari memori browser sebelum keluar, supaya tidak terlihat pengguna berikutnya.
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/masuk", replace: true });
  }

  const menu = [
    { to: "/panitia", label: "Pendaftar", Icon: Users },
    { to: "/panitia/pembayaran", label: "Pembayaran", Icon: CreditCard },
    { to: "/panitia/berita", label: "Berita", Icon: Newspaper },
    { to: "/panitia/biaya", label: "Biaya", Icon: Banknote },
    { to: "/panitia/kontak", label: "Kontak", Icon: Phone },
  ] as const;

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row print:block">
      <aside className="flex shrink-0 flex-col border-b border-border bg-card lg:min-h-screen lg:w-60 lg:border-r lg:border-b-0 print:hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 lg:block lg:py-6">
          <div>
            <p className="font-display text-xl leading-none">Bina Insani</p>
            <p className="mt-1 text-sm text-muted-foreground">Panel panitia</p>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <Button asChild variant="ghost" size="sm">
              <Link to="/">Situs</Link>
            </Button>
            <Button variant="outline" size="sm" onClick={keluar}>
              Keluar
            </Button>
          </div>
        </div>

        <nav
          aria-label="Menu panitia"
          className="flex gap-1 px-3 pb-3 lg:flex-1 lg:flex-col lg:pb-0"
        >
          {menu.map(({ to, label, Icon }) => {
            // "Pendaftar" mencakup /panitia dan halaman detail /panitia/<id>, tetapi bukan Berita, Biaya, atau Kontak.
            const bagianLain = menu.slice(1).some((m) => path.startsWith(m.to));
            const aktif =
              to === "/panitia" ? path.startsWith("/panitia") && !bagianLain : path.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-sm px-3 py-2 text-sm hover:bg-background hover:text-foreground",
                  aktif ? "bg-background font-medium text-foreground" : "text-foreground/80",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden space-y-3 border-t border-border px-5 py-4 text-sm lg:block">
          <p className="truncate text-muted-foreground" title={session?.user.email ?? ""}>
            {session?.user.email}
          </p>
          <p className="text-muted-foreground">
            {bisaVerifikasi ? "Akses panitia" : "Akses baca (pimpinan)"}
          </p>
          <div className="flex flex-col items-start gap-2">
            <Link to="/" className="inline-flex items-center gap-1.5 link-quiet">
              <ExternalLink className="size-3.5" aria-hidden /> Lihat situs
            </Link>
            <button
              type="button"
              onClick={keluar}
              className="inline-flex items-center gap-1.5 link-quiet"
            >
              <LogOut className="size-3.5" aria-hidden /> Keluar
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
