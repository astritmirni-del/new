import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** Klasa të përbashkëta — i njëjti stil si qendra e biznesit (super admin) */
export const adminPageBg = "bg-slate-50";
export const adminCard =
  "bg-white rounded-2xl border border-slate-200/80 shadow-sm";
export const adminCardPad = `${adminCard} p-5`;
export const adminMuted = "text-slate-500";
export const adminTitle = "text-slate-900 font-extrabold tracking-tight";
export const adminInput =
  "w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400";
export const adminBtnPrimary =
  "h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/20 transition";
export const adminBtnGhost =
  "h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition";

export function AdminPageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-1">
      <h2 className={`text-lg ${adminTitle}`}>{title}</h2>
      {subtitle && <p className={`text-sm mt-0.5 ${adminMuted}`}>{subtitle}</p>}
    </div>
  );
}

export function AdminCard({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${adminCardPad} ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 mb-4">
          {title && <h3 className={`text-sm ${adminTitle}`}>{title}</h3>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function AdminStatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: "blue" | "green" | "purple" | "amber" | "rose" | "emerald";
}) {
  const iconBg: Record<string, string> = {
    blue: "bg-blue-500/10 text-blue-600",
    green: "bg-emerald-500/10 text-emerald-600",
    purple: "bg-violet-500/10 text-violet-600",
    amber: "bg-amber-500/10 text-amber-600",
    rose: "bg-rose-500/10 text-rose-600",
    emerald: "bg-emerald-500/10 text-emerald-600",
  };
  return (
    <div className={`${adminCardPad} flex flex-col`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={`text-[11px] font-bold uppercase tracking-wider ${adminMuted}`}>{label}</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{value}</p>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg[tone]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {hint && <p className={`text-xs mt-3 font-medium ${adminMuted}`}>{hint}</p>}
    </div>
  );
}

export function AdminStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    approved: "bg-emerald-500/15 text-emerald-700",
    pending: "bg-amber-500/15 text-amber-700",
    suspended: "bg-rose-500/15 text-rose-700",
    rejected: "bg-slate-500/15 text-slate-600",
    open: "bg-blue-500/15 text-blue-700",
    completed: "bg-emerald-500/15 text-emerald-700",
    cancelled: "bg-slate-400/15 text-slate-600",
  };
  return (
    <span
      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
        styles[status] ?? "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}
