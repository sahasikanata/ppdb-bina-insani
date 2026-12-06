import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth";
import { gelombangQuery } from "@/lib/ppdb-queries";
import { kontenQuery } from "@/lib/konten";
import { urlAbsolut } from "@/lib/situs";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-8xl text-foreground">404</h1>
        <h2 className="mt-4 text-xl text-foreground">Halaman tidak ditemukan</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Halaman yang Anda cari tidak ada atau sudah dipindahkan.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Kembali ke beranda
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Halaman gagal dimuat
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Terjadi kesalahan di sisi kami. Coba muat ulang, atau kembali ke beranda.
        </p>
        {import.meta.env.DEV ? (
          <pre className="mt-4 max-h-48 overflow-auto rounded-sm border border-border bg-card p-3 text-left text-xs whitespace-pre-wrap">
            {error instanceof Error
              ? `${error.name}: ${error.message}\n\n${(error.stack ?? "").split("\n").slice(1, 9).join("\n")}`
              : String(error)}
          </pre>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Coba lagi
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ke beranda
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Gambar pratinjau tautan (logo pondok) dipasang di sini dengan sengaja: seluruh halaman milik satu
    // lembaga yang sama, jadi tautan apa pun yang dibagikan lewat WhatsApp tampil dengan logo.
    // Halaman yang punya gambar sendiri (mis. satu berita) boleh menimpanya lewat head()-nya.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "PPDB Pondok Pesantren Bina Insani Semarang" },
      {
        name: "description",
        content: "Penerimaan santri baru Pondok Pesantren Mahasiswa Bina Insani Semarang.",
      },
      { name: "author", content: "Pondok Pesantren Bina Insani Semarang" },
      { property: "og:title", content: "PPDB Pondok Pesantren Bina Insani Semarang" },
      {
        property: "og:description",
        content: "Penerimaan santri baru Pondok Pesantren Mahasiswa Bina Insani Semarang.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: urlAbsolut("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: urlAbsolut("/og-image.png") },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { rel: "icon", href: "/favicon-48.png", type: "image/png", sizes: "48x48" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Amiri&family=Hanken+Grotesk:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&display=swap",
      },
    ],
  }),
  loader: async ({ context }) => {
    const [gelombang] = await Promise.all([
      context.queryClient.ensureQueryData(gelombangQuery),
      context.queryClient.ensureQueryData(kontenQuery), // tidak pernah gagal: ada data bawaan
    ]);
    return gelombang;
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Panel panitia punya kerangka sendiri; header dan footer situs publik tidak dipasang di sana.
  const diPanelPanitia = useRouterState({
    select: (s) =>
      s.location.pathname === "/panitia" || s.location.pathname.startsWith("/panitia/"),
  });

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AuthProvider>
        {diPanelPanitia ? (
          <Outlet />
        ) : (
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">
              <Outlet />
            </main>
            <SiteFooter />
          </div>
        )}
        <Toaster position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
