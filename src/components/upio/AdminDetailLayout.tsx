import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, ShieldCheck, RefreshCw, Eye, Menu, X,
  type LucideIcon,
} from "lucide-react";
import { adminPageBg } from "./admin-ui";

export type AdminDetailTab = {
  id: string;
  label: string;
  icon: LucideIcon;
};

type Props = {
  entityName: string;
  entitySubtitle?: string;
  breadcrumb?: string;
  activeTab: string;
  onTabChange: (id: string) => void;
  tabs: AdminDetailTab[];
  onBack?: () => void;
  onRefresh?: () => void;
  onPreview?: () => void;
  headerBadge?: ReactNode;
  children: ReactNode;
};

export function AdminDetailLayout({
  entityName,
  entitySubtitle,
  breadcrumb = "Detaje",
  activeTab,
  onTabChange,
  tabs,
  onBack,
  onRefresh,
  onPreview,
  headerBadge,
  children,
}: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-950">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Mbyll"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-slate-800 bg-slate-900 text-slate-100 transform transition-transform duration-300 lg:translate-x-0 lg:static ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-4 border-b border-slate-800">
          <Link
            to="/admin"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kthehu te Admin
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-400">Super Admin</p>
              <p className="text-xs font-medium truncate max-w-[140px]">{entityName}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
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
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur-xl app-safe-top">
          <div className="px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onBack) {
                  onBack();
                } else {
                  setSidebarOpen(true);
                }
              }}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-800 text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-extrabold text-white truncate">{entityName}</h1>
                {headerBadge}
              </div>
              {entitySubtitle && (
                <p className="text-xs text-slate-400 truncate">{entitySubtitle}</p>
              )}
            </div>
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-300"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            {onPreview && (
              <button
                type="button"
                onClick={onPreview}
                title="Pamja si përdorues"
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-300"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="lg:hidden px-2 pb-2 flex gap-1 overflow-x-auto scrollbar-hide">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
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
          <span className="text-slate-400">{breadcrumb}</span>
          <span>/</span>
          <span className="text-slate-200 font-semibold truncate">{entityName}</span>
        </div>

        <main className={`flex-1 p-4 lg:p-6 overflow-y-auto ${adminPageBg}`}>
          <div className="max-w-6xl mx-auto space-y-4">{children}</div>
        </main>
      </div>
    </div>
  );
}
