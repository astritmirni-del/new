import { Link } from "@tanstack/react-router";
import { Bell, Search, Menu } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/i18n/I18nProvider";

interface AppHeaderProps {
  title?: string;
  showSearch?: boolean;
  showNotifications?: boolean;
  variant?: "home" | "default" | "transparent";
}

export function AppHeader({
  title,
  showSearch = true,
  showNotifications = true,
  variant = "default",
}: AppHeaderProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  const headerVariants = {
    home: "bg-gradient-to-b from-background via-background/95 to-transparent sticky top-0 z-50",
    default: "bg-background/95 backdrop-blur-md sticky top-0 z-50 border-b border-border/40",
    transparent: "sticky top-0 z-50",
  };

  return (
    <header
      className={`${headerVariants[variant]} safe-top`}
      style={{
        paddingTop: "var(--app-safe-top-tight, 0.75rem)",
      }}
    >
      <div className="max-w-[480px] mx-auto px-4 py-3 flex items-center justify-between gap-2">
        {/* Left: Logo/Brand */}
        <Link to="/" className="flex items-center gap-2 shrink-0 tap-highlight-none group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-lg group-hover:shadow-primary/40 transition-all duration-300">
            <span className="text-white font-black text-lg">U</span>
          </div>
          <span className="hidden sm:block text-base font-black text-foreground">UPIO</span>
        </Link>

        {/* Center: Search (optional, hidden on some pages) */}
        {showSearch && (
          <div className="hidden md:flex flex-1 max-w-xs mx-4 items-center gap-2 h-10 px-3 rounded-full bg-muted/50 hover:bg-muted transition-colors">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder={t("search") || "Kërko..."}
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground"
              readOnly
            />
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {showSearch && (
            <Link
              to="/search"
              className="md:hidden w-10 h-10 rounded-full bg-muted/50 hover:bg-muted active:scale-95 flex items-center justify-center transition-all duration-200 tap-highlight-none"
              aria-label="Search"
            >
              <Search className="w-5 h-5 text-foreground" />
            </Link>
          )}

          {showNotifications && (
            <Link
              to="/notifications"
              className="w-10 h-10 rounded-full bg-muted/50 hover:bg-muted active:scale-95 flex items-center justify-center transition-all duration-200 tap-highlight-none relative group"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-foreground group-hover:text-primary transition-colors" />
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center shadow-lg shadow-rose-500/20">
                2
              </span>
            </Link>
          )}

          {user && (
            <Link
              to="/profile"
              className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 active:scale-95 flex items-center justify-center transition-all duration-200 tap-highlight-none border border-primary/20"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white text-xs font-bold">
                {user.user_metadata?.full_name?.charAt(0) || user.email?.charAt(0) || "U"}
              </div>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
