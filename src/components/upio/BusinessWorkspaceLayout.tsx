import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, Building2, Crown, Eye, RefreshCw, ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export type WorkspaceNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export type WorkspaceNavGroup = {
  title: string;
  items: WorkspaceNavItem[];
};

export type WorkspaceBusiness = {
  id: string;
  name: string;
  city: string;
  category: string;
  status: string;
  rating?: number;
  reviews_count?: number;
  is_vip?: boolean;
  cover_url?: string | null;
};

type Props = {
  mode: "admin" | "owner";
  business: WorkspaceBusiness;
  activeTab: string;
  onTabChange: (tab: string) => void;
  navGroups: WorkspaceNavGroup[];
  onBack: () => void;
  onRefresh?: () => void;
  onPreview?: () => void;
  backLabel?: string;
  children: ReactNode;
};

export function BusinessWorkspaceLayout({
  mode,
  business,
  activeTab,
  onTabChange,
  navGroups,
  onBack,
  onRefresh,
  onPreview,
  backLabel,
  children,
}: Props) {
  const isAdmin = mode === "admin";

  return (
    <div className={`min-h-[100dvh] flex ${isAdmin ? "bg-slate-950" : "bg-muted/30"}`}>
      {/* Sidebar — desktop */}
      <aside
        className={`hidden lg:flex flex-col w-64 shrink-0 border-r ${
          isAdmin
            ? "bg-slate-900 border-slate-800 text-slate-100"
            : "bg-card border-border"
        }`}
      >
        <div className={`p-4 border-b ${isAdmin ? "border-slate-800" : "border-border"}`}>
          <button
            type="button"
            onClick={onBack}
            className={`flex items-center gap-2 text-xs font-semibold mb-3 ${
              isAdmin ? "text-slate-400 hover:text-white" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {backLabel ?? (isAdmin ? "Kthehu te Admin" : "Dashboard")}
          </button>
          <div className="flex items-center gap-2">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isAdmin ? "bg-blue-600" : "bg-primary"
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-white" />
              ) : (
                <Building2 className="w-4 h-4 text-primary-foreground" />
              )}
            </div>
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-wider ${isAdmin ? "text-blue-400" : "text-primary"}`}>
                {isAdmin ? "Super Admin" : "Panel Biznesi"}
              </p>
              <p className="text-xs font-medium truncate max-w-[140px]">{business.name}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p
                className={`px-2 mb-1.5 text-[10px] font-bold uppercase tracking-widest ${
                  isAdmin ? "text-slate-500" : "text-muted-foreground"
                }`}
              >
                {group.title}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onTabChange(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                          active
                            ? isAdmin
                              ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                              : "bg-primary text-primary-foreground shadow-glow"
                            : isAdmin
                              ? "text-slate-300 hover:bg-slate-800"
                              : "text-foreground hover:bg-secondary"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="flex-1 text-left truncate">{item.label}</span>
                        {item.badge != null && item.badge > 0 && (
                          <span
                            className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                              active ? "bg-white/20" : "bg-rose-500 text-white"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
            isAdmin ? "bg-slate-900/95 border-slate-800" : "bg-card/95 border-border"
          }`}
        >
          <div className="px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className={`lg:hidden p-2 rounded-xl ${isAdmin ? "hover:bg-slate-800" : "hover:bg-muted"}`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            {business.cover_url ? (
              <img
                src={business.cover_url}
                alt=""
                className="w-11 h-11 rounded-xl object-cover border border-white/10 shrink-0"
              />
            ) : (
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                  isAdmin ? "bg-slate-800" : "bg-secondary"
                }`}
              >
                <Building2 className={`w-5 h-5 ${isAdmin ? "text-slate-400" : "text-muted-foreground"}`} />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1
                  className={`text-base font-extrabold truncate ${
                    isAdmin ? "text-white" : "text-foreground"
                  }`}
                >
                  {business.name}
                </h1>
                {business.is_vip && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
                <StatusChip status={business.status} admin={isAdmin} />
              </div>
              <p className={`text-xs truncate ${isAdmin ? "text-slate-400" : "text-muted-foreground"}`}>
                {business.category} · {business.city}
                {business.rating != null && (
                  <> · ⭐ {Number(business.rating).toFixed(1)} ({business.reviews_count ?? 0})</>
                )}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  title="Rifresko"
                  className={`p-2 rounded-xl ${isAdmin ? "hover:bg-slate-800 text-slate-300" : "hover:bg-muted"}`}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
              {onPreview && (
                <button
                  type="button"
                  onClick={onPreview}
                  title="Pamja publike"
                  className={`p-2 rounded-xl ${isAdmin ? "hover:bg-slate-800 text-slate-300" : "hover:bg-muted"}`}
                >
                  <Eye className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          </header>

        {/* Mobile nav fixed bottom */}
        <div className="lg:hidden fixed inset-x-0 bottom-0 left-0 right-0 z-40 bg-slate-900/95 border-t border-slate-800 backdrop-blur-xl px-2 pt-2">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {navGroups.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition ${
                    active
                      ? isAdmin
                        ? "bg-blue-600 text-white"
                        : "bg-primary text-primary-foreground"
                      : isAdmin
                        ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        : "bg-secondary hover:bg-secondary/90"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Breadcrumb admin */}
        {isAdmin && (
          <div className="hidden sm:flex items-center gap-1.5 px-6 py-2 bg-slate-900/50 border-b border-slate-800 text-xs text-slate-500">
            <Link to="/admin" className="hover:text-blue-400 font-medium">
              Admin
            </Link>
            <span>/</span>
            <span className="text-slate-400">Bizneset</span>
            <span>/</span>
            <span className="text-slate-200 font-semibold truncate">{business.name}</span>
          </div>
        )}

        <main
          className={`flex-1 p-4 lg:p-6 overflow-y-auto pb-6 ${
            isAdmin ? "bg-slate-50" : "bg-background"
          }`}
        >
          <div className="max-w-6xl mx-auto space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}

function StatusChip({ status, admin }: { status: string; admin: boolean }) {
  const styles: Record<string, string> = {
    approved: "bg-emerald-500/20 text-emerald-400",
    pending: "bg-amber-500/20 text-amber-400",
    suspended: "bg-rose-500/20 text-rose-400",
    rejected: "bg-slate-500/20 text-slate-400",
  };
  return (
    <span
      className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
        styles[status] ?? (admin ? "bg-slate-700 text-slate-300" : "bg-muted")
      }`}
    >
      {status}
    </span>
  );
}

/** Kartat e shpejta në qendrën e kontrollit */
export function WorkspaceQuickActions({
  actions,
}: {
  actions: Array<{
    id: string;
    label: string;
    description: string;
    icon: LucideIcon;
    onClick: () => void;
    tone?: "primary" | "neutral" | "warn";
  }>;
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {actions.map((a) => {
        const Icon = a.icon;
        const tone =
          a.tone === "primary"
            ? "border-blue-200 bg-gradient-to-br from-blue-50 to-white hover:border-blue-400"
            : a.tone === "warn"
              ? "border-amber-200 bg-amber-50/80 hover:border-amber-400"
              : "border-border bg-card hover:border-primary/40";
        return (
          <button
            key={a.id}
            type="button"
            onClick={a.onClick}
            className={`text-left p-4 rounded-2xl border shadow-sm transition press-scale ${tone}`}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
              <Icon className="w-5 h-5" />
            </div>
            <p className="font-extrabold text-sm text-foreground">{a.label}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{a.description}</p>
          </button>
        );
      })}
    </div>
  );
}

export function WorkspacePageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-2">
      <h2 className="text-lg font-extrabold text-foreground tracking-tight">{title}</h2>
      {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
    </div>
  );
}
