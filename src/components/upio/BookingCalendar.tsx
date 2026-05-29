import { useMemo, useState } from "react";
import {
  ChevronLeft, ChevronRight, Calendar as CalIcon, Clock, CheckCircle2, XCircle,
  UserX, RotateCcw, Users, X, Phone, DollarSign, FileText, User as UserIcon, Wrench,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

export type CalendarBooking = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled" | "no_show" | "rescheduled";
  notes: string | null;
  total_price: number | null;
  business_id: string;
  service_id: string | null;
  user_id: string;
  staff_id?: string | null;
};

export type StaffOption = { id: string; full_name: string };
export type CustomerOption = { id: string; full_name: string | null; phone?: string | null };
export type ServiceOption = { id: string; name: string };

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d); x.setDate(x.getDate() + n); return x;
}
function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

const STATUS_META: Record<string, { dot: string; label: string; chip: string }> = {
  pending:     { dot: "bg-amber-500",   label: "Në pritje",   chip: "bg-amber-500/12 text-amber-700 border-amber-500/30" },
  approved:    { dot: "bg-emerald-500", label: "Konfirmuar",  chip: "bg-emerald-500/12 text-emerald-700 border-emerald-500/30" },
  completed:   { dot: "bg-sky-500",     label: "Përfunduar",  chip: "bg-sky-500/12 text-sky-700 border-sky-500/30" },
  cancelled:   { dot: "bg-rose-500",    label: "Anuluar",     chip: "bg-rose-500/12 text-rose-700 border-rose-500/30" },
  rejected:    { dot: "bg-rose-500",    label: "Refuzuar",    chip: "bg-rose-500/12 text-rose-700 border-rose-500/30" },
  no_show:     { dot: "bg-zinc-500",    label: "No-show",     chip: "bg-zinc-500/12 text-zinc-700 border-zinc-500/30" },
  rescheduled: { dot: "bg-violet-500",  label: "Riprogramuar",chip: "bg-violet-500/12 text-violet-700 border-violet-500/30" },
};

type Props = {
  bookings: CalendarBooking[];
  onChanged: () => void;
  staff?: StaffOption[];
  customers?: CustomerOption[];
  services?: ServiceOption[];
  editable?: boolean;
};

export function BookingCalendar({ bookings, onChanged, staff = [], customers = [], services = [], editable = true }: Props) {
  const [view, setView] = useState<"day" | "week" | "list">("week");
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<CalendarBooking | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "customer" | "price">("date");

  const days = useMemo(() => {
    if (view === "day") return [anchor];
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [view, anchor]);

  const filteredAll = useMemo(() => {
    let arr = bookings;
    if (staffFilter !== "all") {
      arr = staffFilter === "none" ? arr.filter((b) => !b.staff_id) : arr.filter((b) => b.staff_id === staffFilter);
    }
    if (statusFilter !== "all") arr = arr.filter((b) => b.status === statusFilter);
    
    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      arr = arr.filter((b) => {
        const cust = customers.find((c) => c.id === b.user_id);
        const svc = services.find((s) => s.id === b.service_id);
        return (
          b.id.toLowerCase().includes(term) ||
          b.booking_date.includes(term) ||
          b.booking_time.includes(term) ||
          (cust?.full_name || "").toLowerCase().includes(term) ||
          (cust?.phone || "").includes(term) ||
          (svc?.name || "").toLowerCase().includes(term)
        );
      });
    }
    return arr;
  }, [bookings, staffFilter, statusFilter, searchTerm, customers, services]);

  const grouped = useMemo(() => {
    const m: Record<string, CalendarBooking[]> = {};
    for (const b of filteredAll) (m[b.booking_date] ??= []).push(b);
    Object.values(m).forEach((arr) => arr.sort((a, b) => a.booking_time.localeCompare(b.booking_time)));
    return m;
  }, [filteredAll]);

  // For list view - sort bookings
  const sortedForList = useMemo(() => {
    let arr = [...filteredAll];
    switch (sortBy) {
      case "customer":
        arr.sort((a, b) => {
          const aCust = customers.find((c) => c.id === a.user_id)?.full_name || "";
          const bCust = customers.find((c) => c.id === b.user_id)?.full_name || "";
          return aCust.localeCompare(bCust);
        });
        break;
      case "price":
        arr.sort((a, b) => Number(b.total_price || 0) - Number(a.total_price || 0));
        break;
      case "date":
      default:
        arr.sort((a, b) => `${b.booking_date}${b.booking_time}`.localeCompare(`${a.booking_date}${a.booking_time}`));
    }
    return arr;
  }, [filteredAll, sortBy, customers]);

  // KPI for current view range
  const rangeKPI = useMemo(() => {
    const inRange = filteredAll.filter((b) => days.some((d) => fmtDate(d) === b.booking_date));
    const completed = inRange.filter((b) => b.status === "completed");
    const pending = inRange.filter((b) => b.status === "pending");
    const revenue = completed.reduce((s, b) => s + (Number(b.total_price) || 0), 0);
    return { total: inRange.length, completed: completed.length, pending: pending.length, revenue };
  }, [filteredAll, days]);

  const updateStatus = async (id: string, status: CalendarBooking["status"]) => {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Statusi u përditësua");
    setSelected((s) => (s && s.id === id ? { ...s, status } : s));
    onChanged();
  };

  const label = view === "day"
    ? anchor.toLocaleDateString("sq-AL", { weekday: "long", day: "2-digit", month: "long" })
    : `${days[0].toLocaleDateString("sq-AL", { day: "2-digit", month: "short" })} – ${days[6].toLocaleDateString("sq-AL", { day: "2-digit", month: "short" })}`;

  const customerOf = (uid: string) => customers.find((c) => c.id === uid);
  const serviceOf = (sid: string | null) => (sid ? services.find((s) => s.id === sid) : undefined);
  const staffOf = (sid?: string | null) => (sid ? staff.find((s) => s.id === sid) : undefined);

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col gap-2 bg-card border border-border rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setAnchor(addDays(anchor, view === "day" ? -1 : -7))} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center press-scale">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 text-center min-w-0">
            <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-[0.18em] leading-none">{view === "day" ? "Ditë" : view === "week" ? "Javë" : "Lista"}</p>
            <p className="text-sm font-extrabold capitalize leading-tight truncate">
              {view === "list" ? `${filteredAll.length} rezervime` : label}
            </p>
          </div>
          {view !== "list" && (
            <button onClick={() => setAnchor(addDays(anchor, view === "day" ? 1 : 7))} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center press-scale">
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <div className="inline-flex bg-secondary rounded-full p-0.5">
            {(["day", "week", "list"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold transition ${view === v ? "bg-card shadow-soft text-foreground" : "text-muted-foreground"}`}>
                {v === "day" ? "Ditë" : v === "week" ? "Javë" : "Listë"}
              </button>
            ))}
          </div>
          <button onClick={() => setAnchor(new Date())} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold press-scale flex items-center gap-1">
            <CalIcon className="w-3 h-3" /> Sot
          </button>
        </div>

        {/* Search for list view */}
        {view === "list" && (
          <input
            type="text"
            placeholder="Kërko sipas emrit, telefoni, shërbimi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
          />
        )}
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-2">
        <KPI label="Total" value={rangeKPI.total} />
        <KPI label="Pritje" value={rangeKPI.pending} accent="text-amber-600" />
        <KPI label="Përfundu." value={rangeKPI.completed} accent="text-emerald-600" />
        <KPI label="Të ardhura" value={formatMKD(rangeKPI.revenue, 0)} accent="text-emerald-700" />
      </div>

      {/* Status filter */}
      <div className="flex gap-1 overflow-x-auto scrollbar-hide -mx-1 px-1">
        {(["all", "pending", "approved", "completed", "cancelled", "no_show"] as const).map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`shrink-0 text-[10px] font-extrabold uppercase tracking-wide px-2.5 h-7 rounded-full press-scale border ${
              statusFilter === s ? "bg-foreground text-background border-foreground" : "bg-card text-muted-foreground border-border"
            }`}>
            {s === "all" ? "Të gjitha" : STATUS_META[s]?.label ?? s}
          </button>
        ))}
      </div>

      {/* Staff filter */}
      {staff.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide -mx-1 px-1 pb-1">
          <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <button onClick={() => setStaffFilter("all")} className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${staffFilter === "all" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>Të gjithë</button>
          <button onClick={() => setStaffFilter("none")} className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${staffFilter === "none" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>Pa staf</button>
          {staff.map((s) => (
            <button key={s.id} onClick={() => setStaffFilter(s.id)} className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${staffFilter === s.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{s.full_name}</button>
          ))}
        </div>
      )}

      {/* List view */}
      {view === "list" && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {sortedForList.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">Asnjë rezervim nuk përputhet me filtrat</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-3 py-2 text-left font-extrabold text-xs text-muted-foreground uppercase tracking-wider">Data</th>
                    <th className="px-3 py-2 text-left font-extrabold text-xs text-muted-foreground uppercase tracking-wider">
                      <button onClick={() => setSortBy(sortBy === "customer" ? "date" : "customer")} className="hover:text-foreground">
                        {sortBy === "customer" && "👆 "}Klienti
                      </button>
                    </th>
                    <th className="px-3 py-2 text-left font-extrabold text-xs text-muted-foreground uppercase tracking-wider">Shërbim</th>
                    <th className="px-3 py-2 text-left font-extrabold text-xs text-muted-foreground uppercase tracking-wider">Stafi</th>
                    <th className="px-3 py-2 text-center font-extrabold text-xs text-muted-foreground uppercase tracking-wider">
                      <button onClick={() => setSortBy(sortBy === "price" ? "date" : "price")} className="hover:text-foreground">
                        {sortBy === "price" && "👆 "}Çmimi
                      </button>
                    </th>
                    <th className="px-3 py-2 text-center font-extrabold text-xs text-muted-foreground uppercase tracking-wider">Statusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sortedForList.map((b) => {
                    const cust = customers.find((c) => c.id === b.user_id);
                    const svc = services.find((s) => s.id === b.service_id);
                    const staff_member = staffOf(b.staff_id);
                    const meta = STATUS_META[b.status];
                    return (
                      <tr
                        key={b.id}
                        onClick={() => setSelected(b)}
                        className="hover:bg-secondary/50 cursor-pointer transition"
                      >
                        <td className="px-3 py-2 whitespace-nowrap font-medium text-xs">{b.booking_date} {b.booking_time}</td>
                        <td className="px-3 py-2">
                          <div>
                            <p className="text-xs font-semibold">{cust?.full_name || "Klient"}</p>
                            {cust?.phone && <p className="text-[11px] text-muted-foreground">{cust.phone}</p>}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-xs">{svc?.name || "—"}</td>
                        <td className="px-3 py-2 text-xs">{staff_member?.full_name || "—"}</td>
                        <td className="px-3 py-2 text-center font-semibold text-emerald-700 text-xs">
                          {b.total_price ? formatMKD(Number(b.total_price), 0) : "—"}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] font-extrabold px-2 py-1 rounded-full border ${meta?.chip}`}>
                            {meta?.label || b.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Calendar grid */}
      {view !== "list" && (
      <div className={`grid gap-2 ${view === "day" ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-7"}`}>
        {days.map((d) => {
          const key = fmtDate(d);
          const items = grouped[key] ?? [];
          const isToday = key === fmtDate(new Date());
          return (
            <div key={key} className={`rounded-2xl border p-2 min-h-[96px] ${isToday ? "border-primary/50 bg-primary/5" : "border-border bg-card"}`}>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
                  {d.toLocaleDateString("sq-AL", { weekday: "short" })}
                </p>
                <p className={`text-sm font-extrabold ${isToday ? "text-primary" : ""}`}>{d.getDate()}</p>
              </div>
              {items.length === 0 ? (
                <p className="text-[11px] text-muted-foreground/50 text-center py-2">—</p>
              ) : (
                <div className="space-y-1">
                  {items.map((b) => {
                    const meta = STATUS_META[b.status] ?? STATUS_META.pending;
                    const cust = customerOf(b.user_id);
                    const svc = serviceOf(b.service_id);
                    return (
                      <button key={b.id} onClick={() => setSelected(b)}
                        className="w-full text-left rounded-lg border border-border bg-background hover:bg-secondary/50 transition px-2 py-1.5 press-scale">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} shrink-0`} />
                          <span className="text-[11px] font-extrabold tabular-nums">{b.booking_time.slice(0, 5)}</span>
                          {b.total_price ? <span className="ml-auto text-[10px] text-emerald-700 font-bold">{formatMKD(Number(b.total_price), 0)}</span> : null}
                        </div>
                        {(cust || svc) && (
                          <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                            {cust?.full_name || "Klient"}{svc ? ` · ${svc.name}` : ""}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      )}

      {/* Detail sheet */}
      {selected && (
        <>
          <div onClick={() => setSelected(null)} className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" />
          <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-card rounded-t-3xl z-50 border-t border-border shadow-pop pop-in pb-safe-bottom">
            <div className="px-5 pt-3 pb-4">
              <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-3" />
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">Rezervim</p>
                  <h3 className="text-lg font-extrabold leading-tight truncate">
                    {selected.booking_date} · {selected.booking_time.slice(0, 5)}
                  </h3>
                </div>
                <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center press-scale">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-full border ${STATUS_META[selected.status]?.chip ?? ""}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_META[selected.status]?.dot}`} />
                {STATUS_META[selected.status]?.label ?? selected.status}
              </span>

              <div className="mt-3 space-y-2 text-sm">
                {customerOf(selected.user_id) && (
                  <DetailRow icon={UserIcon} label="Klient" value={customerOf(selected.user_id)?.full_name || "—"} sub={customerOf(selected.user_id)?.phone || undefined} />
                )}
                {serviceOf(selected.service_id) && (
                  <DetailRow icon={Wrench} label="Shërbim" value={serviceOf(selected.service_id)?.name || "—"} />
                )}
                {staffOf(selected.staff_id) && (
                  <DetailRow icon={Users} label="Staf" value={staffOf(selected.staff_id)?.full_name || "—"} />
                )}
                {selected.total_price != null && (
                  <DetailRow icon={DollarSign} label="Çmimi" value={formatMKD(Number(selected.total_price), 0)} />
                )}
                {selected.notes && (
                  <DetailRow icon={FileText} label="Shënime" value={selected.notes} />
                )}
              </div>

              <div className="mt-4">
                {!editable ? (
                  <div className="text-sm text-muted-foreground">Ky është modalitet vetëm-për-shikim sepse licensa e biznesit është e papërtërirë.</div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {selected.status === "pending" && (
                      <>
                        <ActionBtn onClick={() => updateStatus(selected.id, "approved")} icon={CheckCircle2} label="Konfirmo" tone="emerald" />
                        <ActionBtn onClick={() => updateStatus(selected.id, "rejected")} icon={XCircle} label="Refuzo" tone="rose" />
                      </>
                    )}
                    {selected.status === "approved" && (
                      <>
                        <ActionBtn onClick={() => updateStatus(selected.id, "completed")} icon={CheckCircle2} label="Përfundo" tone="sky" />
                        <ActionBtn onClick={() => updateStatus(selected.id, "no_show")} icon={UserX} label="No-show" tone="zinc" />
                        <ActionBtn onClick={() => updateStatus(selected.id, "rescheduled")} icon={RotateCcw} label="Riprogramo" tone="violet" />
                        <ActionBtn onClick={() => updateStatus(selected.id, "cancelled")} icon={XCircle} label="Anulo" tone="rose" />
                      </>
                    )}
                    {(selected.status === "completed" || selected.status === "cancelled" || selected.status === "no_show" || selected.status === "rejected" || selected.status === "rescheduled") && (
                      <ActionBtn onClick={() => updateStatus(selected.id, "pending")} icon={RotateCcw} label="Rikthe në pritje" tone="zinc" full />
                    )}
                  </div>
                )}
              </div>
              {customerOf(selected.user_id)?.phone && (
                <a href={`tel:${customerOf(selected.user_id)?.phone}`} className="mt-2 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 text-emerald-700 text-xs font-extrabold press-scale">
                  <Phone className="w-3.5 h-3.5" /> Telefono klientin
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function KPI({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card px-2 py-1.5">
      <p className={`text-sm font-extrabold leading-none ${accent ?? ""}`}>{value}</p>
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, sub }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start gap-2 p-2 rounded-lg bg-muted/40">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground leading-none">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
        {sub && <p className="text-[11px] text-muted-foreground truncate">{sub}</p>}
      </div>
    </div>
  );
}

function ActionBtn({ onClick, icon: Icon, label, tone, full }: {
  onClick: () => void; icon: React.ComponentType<{ className?: string }>; label: string;
  tone: "emerald" | "rose" | "sky" | "zinc" | "violet"; full?: boolean;
}) {
  const cls: Record<string, string> = {
    emerald: "bg-emerald-500 text-white",
    rose: "bg-rose-500 text-white",
    sky: "bg-sky-500 text-white",
    zinc: "bg-zinc-700 text-white",
    violet: "bg-violet-500 text-white",
  };
  return (
    <button onClick={onClick} className={`${full ? "col-span-2" : ""} inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold press-scale ${cls[tone]}`}>
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );
}
