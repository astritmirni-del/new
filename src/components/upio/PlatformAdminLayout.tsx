import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, ShieldCheck, Menu, X, RefreshCw, Bell, LogOut, User,
  type LucideIcon,
} from "lucide-react";
import { adminPageBg } from "./admin-ui";

export type PlatformNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export type PlatformNavGroup = {
  title: string;
  items: PlatformNavItem[];
};

type Props = {
  activeSection: string;
  onSectionChange: (id: string) => void;
  navGroups: PlatformNavGroup[];
  sectionLabel: string;
  sectionSubtitle?: string;
  userEmail?: string | null;
  userRoleLabel: string;
  rolesHint?: string;
  onSignOut: () => void;
  onRefresh?: () => void;
  headerExtra?: ReactNode;
  searchSlot?: ReactNode;
  children: ReactNode;
};

export function PlatformAdminLayout({
  activeSection,
  onSectionChange,
  navGroups,
  sectionLabel,
  sectionSubtitle,
  userEmail,
  userRoleLabel,
  rolesHint,
  onSignOut,
  onRefresh,
  headerExtra,
  searchSlot,
  children,
}: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-950 overflow-x-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Mbyll menunë"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-slate-800 bg-slate-900 text-slate-100 transform transition-transform duration-300 pt-[max(env(safe-area-inset-top),12px)] lg:translate-x-0 lg:static lg:z-auto ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4 pt-2 border-b border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <Link to="/" className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/50 shrink-0">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">UPIO</p>
                <p className="text-sm font-extrabold text-white truncate">Super Admin</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-snug">Qendra e kontrollit të platformës</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title}>
              <p className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {group.title}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSectionChange(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                          active
                            ? "bg-blue-600 text-white shadow-lg shadow-blue-900/40"
                            : "text-slate-300 hover:bg-slate-800"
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

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">
              <User className="w-5 h-5 text-slate-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{userEmail?.split("@")[0] ?? "Admin"}</p>
              <p className="text-[11px] text-blue-400 font-semibold">{userRoleLabel}</p>
              {rolesHint && <p className="text-[10px] text-slate-500 truncate">{rolesHint}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 h-10 rounded-xl border border-slate-700 text-slate-300 text-sm font-semibold hover:bg-slate-800 transition"
          >
            <LogOut className="w-4 h-4" />
            Dil
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur-xl app-safe-top">
          <div className="px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl hover:bg-slate-800 text-slate-300"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base font-extrabold text-white truncate">{sectionLabel}</h1>
                {sectionSubtitle && (
                  <p className="text-xs text-slate-400 truncate">{sectionSubtitle}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {searchSlot}
              {headerExtra}
              <Link
                to="/"
                className="hidden sm:inline-flex h-10 px-3 items-center rounded-xl border border-slate-700 text-slate-300 text-sm font-semibold hover:bg-slate-800"
              >
                Kreu
              </Link>
              <button
                type="button"
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-400"
                aria-label="Njoftime"
              >
                <Bell className="w-4 h-4" />
              </button>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-blue-900/30"
                >
                  <RefreshCw className="w-4 h-4" />
                  Rifresko
                </button>
              )}
            </div>
          </div>

          <div className="lg:hidden px-2 pb-2 flex gap-1 overflow-x-auto scrollbar-hide">
            {navGroups.flatMap((g) => g.items).map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSectionChange(item.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold ${
                    active ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        <div className="hidden sm:flex items-center gap-1.5 px-6 py-2 bg-slate-900/50 border-b border-slate-800 text-xs text-slate-500">
          <Link to="/admin" className="hover:text-blue-400 font-medium">
            Admin
          </Link>
          <span>/</span>
          <span className="text-slate-200 font-semibold">{sectionLabel}</span>
        </div>

        <main className={`flex-1 p-4 lg:p-6 overflow-y-auto overflow-x-hidden ${adminPageBg}`}>
          <div className="max-w-6xl mx-auto space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
