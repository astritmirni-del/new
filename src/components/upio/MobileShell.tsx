import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Home,
  CalendarCheck,
  MessageCircle,
  User,
  Search,
} from "lucide-react";
import { useEffect, useRef, type ReactNode, memo } from "react";
import { NotificationsBell } from "./NotificationsBell";
import { useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/hooks/useAuth";

const bottomTabs = [
  { to: "/", icon: Home, key: "home", label: "Kreu" },
  { to: "/search", icon: Search, key: "search", label: "Kërko" },
  { to: "/bookings", icon: CalendarCheck, key: "bookings", label: "Rezervimet" },
  { to: "/inbox", icon: MessageCircle, key: "inbox", label: "Mesazhet" },
  { to: "/profile", icon: User, key: "profile", label: "Profili" },
] as const;

const consumerOnlyPrefixes = [
  "/",
  "/search",
  "/favorites",
  "/deals",
  "/map",
  "/loyalty",
  "/referrals",
  "/waitlist",
];

interface NavItemProps {
  to: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  active: boolean;
  badge: number;
}

const NavItem = memo(function NavItem({ to, icon: Icon, label, active, badge }: NavItemProps) {
  return (
    <Link
      to={to as any}
      aria-current={active ? "page" : undefined}
      className="relative flex-1 tap-highlight-none press-scale flex flex-col items-center justify-center group transition-all duration-300 ease-out min-h-[44px]"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <div className={`relative flex items-center justify-center w-11 h-11 rounded-full transition-all duration-300 ease-out ${active ? "bg-primary/15 text-primary" : "text-muted-foreground group-hover:text-foreground"}`}>
        <Icon className={`w-6 h-6 transition-all duration-300 ${active ? "scale-110" : "scale-100"}`} strokeWidth={active ? 2.2 : 2} fill={active ? "currentColor" : "none"} />
        {badge > 0 && (
          <span className="absolute -top-1 -right-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold shadow-lg shadow-rose-500/30">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
      </div>
      <span className={`text-[10px] font-semibold mt-0.5 transition-colors duration-300 ${active ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
    </Link>
  );
});

export function MobileShell({
  children,
  hideTabBar = false,
  hideBell = false,
}: {
  children: ReactNode;
  hideTabBar?: boolean;
  hideBell?: boolean;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { user, isBusiness, loading: authLoading } = useAuth();
  const contentRef = useRef<HTMLDivElement | null>(null);
  // bottom nav badges removed

  useEffect(() => {
    const reset = () => {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" as ScrollBehavior });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      }
      contentRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" as ScrollBehavior });
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    };

    reset();
    const frame = window.requestAnimationFrame ? window.requestAnimationFrame(reset) : undefined;
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    if (authLoading || !user || !isBusiness) return;
    const isConsumerRoute =
      pathname === "/" || consumerOnlyPrefixes.some((p) => p !== "/" && pathname.startsWith(p));
    if (isConsumerRoute) {
      // Only redirect on auth state change (not on every pathname change) to avoid
      // replacing history entries and breaking back navigation.
      navigate({ to: "/dashboard", replace: true });
    }
    // Intentionally not depending on `pathname` to avoid triggering on normal navigation
    // which would force replace() and break the browser back button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, isBusiness, navigate]);

  // badge loading removed with bottom nav

  const isHome = pathname === "/";
  const transitionClass = "animate-fade-in";

  const isActive = (to: string) => {
    if (to === "/") return pathname === "/";
    if (to === "/search") return pathname.startsWith("/search");
    if (to === "/bookings") return pathname.startsWith("/bookings");
    if (to === "/inbox") return pathname.startsWith("/inbox");
    if (to === "/profile") return pathname.startsWith("/profile");
    if (to.startsWith("/dashboard")) return pathname.startsWith("/dashboard");
    return pathname === to;
  };

  const navTabs = bottomTabs;

  return (
    <div className="min-h-[100dvh] w-full bg-background flex justify-center overflow-x-hidden" style={{ minHeight: "100dvh" }}>
      <div className="w-full max-w-[480px] min-h-[100dvh] flex flex-col bg-background shadow-lg relative overflow-x-hidden">
        {/* Top-right controls positioned inside shell so they align with the centered container and safe-area */}
        {!hideBell && !isHome && (
          <div
            style={{
              position: "absolute",
              top: "calc(var(--app-safe-top-tight) + 1rem)",
              right: "max(calc((100vw - 480px) / 2 + 0.5rem), 0.5rem)",
              zIndex: 70,
            }}
          >
            <div className="flex items-center gap-2">
              <NotificationsBell variant="inline" />
            </div>
          </div>
        )}

        {/* Scrollable content */}
        <div
          ref={contentRef}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
          style={{
            // Reserve the fixed nav height plus the iOS safe-area inset so content never sits under the bar.
            paddingBottom: "calc(var(--app-nav-height) + env(safe-area-inset-bottom, 0px) + 0.25rem)",
            WebkitOverflowScrolling: "touch",
            touchAction: "pan-y",
            overscrollBehaviorY: "contain",
            scrollBehavior: "auto",
          }}
        >
          <div className="relative min-h-full" style={{ paddingTop: "calc(var(--app-safe-top) + 0.15rem)" }}>
            <div key={pathname} className={`${transitionClass} min-h-full transition-opacity duration-200 ease-out`}>
              {children}
            </div>
          </div>
        </div>

        {!hideTabBar && (
          <nav
            className="fixed bottom-0 z-50 w-[calc(100vw-1rem)] max-w-[440px] -translate-x-1/2 left-1/2 px-3 bg-transparent border-0 shadow-none animate-fade-in"
            style={{
              height: "var(--app-nav-height)",
              paddingTop: "6px",
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.1rem)",
            }}
          >
            <div
              className="mx-auto flex h-[56px] max-w-[440px] items-center justify-between rounded-[20px] bg-white px-4 py-1 border border-white shadow-sm shadow-slate-900/10 backdrop-blur-xl"
              style={{ gap: "1.25rem" }}
            >
              {navTabs.map((tab) => (
                <NavItem
                  key={tab.key}
                  to={tab.to}
                  icon={tab.icon}
                  label={tab.label}
                  active={isActive(tab.to)}
                  badge={0}
                />
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

export const MobileShellMemo = memo(MobileShell);
