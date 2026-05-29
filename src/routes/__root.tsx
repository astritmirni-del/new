import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { useLayoutEffect, useState } from "react";
import { AuthProvider } from "@/hooks/useAuth";
import { I18nProvider } from "@/i18n/I18nProvider";
import { InstallPrompt } from "@/components/upio/InstallPrompt";
import { Splash } from "@/components/upio/Splash";
import { initImageOptimization } from "@/lib/image-optimization";
import { initPerformanceMonitoring, enablePassiveScrolling } from "@/lib/performance-monitor";
import { initializeSentry } from "@/lib/sentry";
import { productionConfig } from "@/lib/production-config";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Faqja nuk u gjet</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Faqja që kërkon nuk ekziston ose është zhvendosur.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Kthehu te kreu
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover" },
      { title: "UPIO — Rezervo shërbime në sekonda" },
      { name: "description", content: "Rezervo berberë, sallone, restorante, hotele dhe 100+ shërbime lokale me UPIO." },
      { name: "theme-color", content: "#fbfbf7" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "UPIO" },
      { name: "format-detection", content: "telephone=no" },
      { property: "og:title", content: "UPIO — Rezervo shërbime në sekonda" },
      { property: "og:description", content: "Rezervo berberë, sallone, restorante, hotele dhe 100+ shërbime lokale me UPIO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "UPIO — Rezervo shërbime në sekonda" },
      { name: "twitter:description", content: "Rezervo berberë, sallone, restorante, hotele dhe 100+ shërbime lokale me UPIO." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/9f40ad0a-7952-499b-b7f2-2a854572a999/id-preview-ba631ac3--62d55c90-e104-49ea-9524-cbe618e7236c.lovable.app-1777066764524.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/9f40ad0a-7952-499b-b7f2-2a854572a999/id-preview-ba631ac3--62d55c90-e104-49ea-9524-cbe618e7236c.lovable.app-1777066764524.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon-192.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      // Font-display swap ensures text is visible immediately with fallback fonts
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" },
      // Preload critical font files for faster rendering
      { rel: "preload", as: "font", href: "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHAPMtMV7hP.woff2", type: "font/woff2", crossOrigin: "anonymous" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sq">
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
  const [showSplash, setShowSplash] = useState(false);
  const location = useLocation();

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;

    window.history.scrollRestoration = "manual";
    document.documentElement.style.scrollBehavior = "auto";

    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      if (document.scrollingElement) {
        document.scrollingElement.scrollTop = 0;
      }
    };

    resetScroll();
    const frame = window.requestAnimationFrame(() => resetScroll());

    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname]);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    initializeSentry();
    initImageOptimization();
    initPerformanceMonitoring();
    enablePassiveScrolling();
    
    const hasSeen = sessionStorage.getItem("upio_splash_seen");
    if (!hasSeen) {
      sessionStorage.setItem("upio_splash_seen", "1");
      setShowSplash(true);
      // Optimized timeout (2500ms) for snappier perceived performance
      const timeout = window.setTimeout(() => setShowSplash(false), 2500);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, []);

  return (
    <AuthProvider>
      <I18nProvider>
        <a className="sr-only focus:not-sr-only" href="#main-content">Shko te përmbajtja</a>
        {productionConfig.maintenanceMode ? (
          <div className="min-h-[100svh] flex flex-col items-center justify-center px-6 text-center">
            <h1 className="text-2xl font-black">UPIO — Mirëmbajtje</h1>
            <p className="text-muted-foreground mt-2 text-sm">Platforma kthehet së shpejti. Provoni përsëri pas pak.</p>
          </div>
        ) : (
          <main id="main-content" className={`${showSplash ? "invisible" : "visible transition-opacity duration-200 ease-out"} safe-bottom`}>
            <Outlet />
          </main>
        )}
        <InstallPrompt />
        <Toaster
          position="bottom-center"
          richColors
          closeButton
          offset="calc(env(safe-area-inset-bottom, 0px) + 1rem)"
          toastOptions={{ style: { marginBottom: "1rem", zIndex: 9999 } }}
        />
        {showSplash && <Splash timeout={2500} />}
      </I18nProvider>
    </AuthProvider>
  );
}
