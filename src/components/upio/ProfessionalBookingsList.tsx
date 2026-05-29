import { useMemo, useState } from "react";
import {
  Calendar, Clock, Search, Filter, Phone, User, ChevronDown,
  CheckCircle2, XCircle, Loader2,
} from "lucide-react";
import { formatMKD } from "@/lib/currency";

export type BookingListRow = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: string;
  notes?: string | null;
  total_price?: number | null;
  deposit_paid?: boolean;
  payment_status?: string | null;
  business_id?: string;
  service_id?: string | null;
  user_id?: string;
  client_name?: string | null;
  client_phone?: string | null;
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  pending: { label: "Në pritje", className: "bg-amber-500/15 text-amber-800" },
  approved: { label: "Konfirmuar", className: "bg-sky-500/15 text-sky-800" },
  completed: { label: "Përfunduar", className: "bg-emerald-500/15 text-emerald-800" },
  cancelled: { label: "Anuluar", className: "bg-slate-500/15 text-slate-700" },
  rejected: { label: "Refuzuar", className: "bg-rose-500/15 text-rose-800" },
  no_show: { label: "Mungesë", className: "bg-orange-500/15 text-orange-800" },
};

type Props = {
  bookings: BookingListRow[];
  businessName?: (id: string) => string | undefined;
  serviceName?: (id: string | null | undefined) => string | undefined;
  showBusiness?: boolean;
  selected?: Set<string>;
  onToggleSelect?: (id: string) => void;
  onStatusChange?: (id: string, status: string) => void;
  emptyTitle?: string;
  emptyHint?: string;
};

export function ProfessionalBookingsList({
  bookings,
  businessName,
  serviceName,
  showBusiness = false,
  selected,
  onToggleSelect,
  onStatusChange,
  emptyTitle = "Asnjë rezervim",
  emptyHint = "Rezervimet e reja shfaqen këtu automatikisht.",
}: Props) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sort, setSort] = useState<"date_desc" | "date_asc" | "price">("date_desc");
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let arr = bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!term) return true;
      const hay = [
        b.client_name,
        b.client_phone,
        b.notes,
        serviceName?.(b.service_id),
        businessName?.(b.business_id ?? ""),
        b.booking_date,
        b.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(term);
    });
    arr = [...arr].sort((a, b) => {
      if (sort === "price") return Number(b.total_price ?? 0) - Number(a.total_price ?? 0);
      const cmp = b.booking_date.localeCompare(a.booking_date);
      return sort === "date_asc" ? -cmp : cmp;
    });
    return arr;
  }, [bookings, q, statusFilter, sort, businessName, serviceName]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const byDate = useMemo(() => {
    const m = new Map<string, BookingListRow[]>();
    for (const b of paged) {
      const key = b.booking_date;
      (m.get(key) ?? m.set(key, []).get(key)!).push(b);
    }
    return Array.from(m.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [paged]);

  if (!bookings.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-10 text-center">
        <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-50" />
        <p className="font-extrabold">{emptyTitle}</p>
        <p className="text-sm text-muted-foreground mt-1">{emptyHint}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label className="flex-1 flex items-center gap-2 h-11 px-3 rounded-2xl bg-card border border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Emër, tel, shërbim, datë…"
            className="flex-1 bg-transparent outline-none text-sm"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          className="h-11 px-3 rounded-2xl bg-card border border-border text-sm font-bold"
        >
          <option value="all">Të gjitha</option>
          <option value="pending">Në pritje</option>
          <option value="approved">Konfirmuar</option>
          <option value="completed">Përfunduar</option>
          <option value="cancelled">Anuluar</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="h-11 px-3 rounded-2xl bg-card border border-border text-sm font-bold"
        >
          <option value="date_desc">Më të rejat</option>
          <option value="date_asc">Më të vjetrat</option>
          <option value="price">Çmimi</option>
        </select>
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          {filtered.length} rezervim{filtered.length !== 1 ? "e" : ""}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)}
              className="text-xs font-bold px-2 py-1 rounded-lg border disabled:opacity-40">←</button>
            <span className="text-xs font-bold">{page + 1}/{totalPages}</span>
            <button type="button" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}
              className="text-xs font-bold px-2 py-1 rounded-lg border disabled:opacity-40">→</button>
          </div>
        )}
      </div>

      {byDate.map(([date, rows]) => {
        const open = expandedDay === null || expandedDay === date;
        const label = new Date(date + "T12:00:00").toLocaleDateString("sq-AL", {
          weekday: "long",
          day: "numeric",
          month: "long",
        });
        return (
          <section key={date} className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft">
            <button
              type="button"
              onClick={() => setExpandedDay(expandedDay === date ? null : date)}
              className="w-full flex items-center justify-between px-4 py-3 bg-secondary/40 press-scale"
            >
              <span className="font-extrabold text-sm">{label}</span>
              <span className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
                {rows.length} <ChevronDown className={`w-4 h-4 transition ${open ? "rotate-180" : ""}`} />
              </span>
            </button>
            {open && (
              <ul className="divide-y divide-border">
                {rows
                  .sort((a, b) => a.booking_time.localeCompare(b.booking_time))
                  .map((b) => (
                    <BookingCard
                      key={b.id}
                      b={b}
                      businessName={showBusiness ? businessName?.(b.business_id ?? "") : undefined}
                      serviceName={serviceName?.(b.service_id)}
                      selected={selected?.has(b.id)}
                      onToggleSelect={onToggleSelect}
                      onStatusChange={onStatusChange}
                    />
                  ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function BookingCard({
  b,
  businessName,
  serviceName,
  selected,
  onToggleSelect,
  onStatusChange,
}: {
  b: BookingListRow;
  businessName?: string;
  serviceName?: string | undefined;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onStatusChange?: (id: string, status: string) => void;
}) {
  const st = STATUS_LABELS[b.status] ?? { label: b.status, className: "bg-muted text-muted-foreground" };
  const time = b.booking_time?.slice(0, 5) ?? "—";

  return (
    <li className={`p-4 ${selected ? "bg-primary-soft/50" : ""}`}>
      <div className="flex gap-3">
        {onToggleSelect && (
          <button
            type="button"
            onClick={() => onToggleSelect(b.id)}
            className={`mt-1 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${
              selected ? "bg-primary border-primary text-primary-foreground" : "border-border"
            }`}
          >
            {selected && <CheckCircle2 className="w-3.5 h-3.5" />}
          </button>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-extrabold text-sm truncate">{serviceName || "Rezervim i përgjithshëm"}</p>
              {businessName && <p className="text-[11px] text-muted-foreground truncate">{businessName}</p>}
            </div>
            <span className={`text-[10px] font-extrabold uppercase px-2 py-1 rounded-full shrink-0 ${st.className}`}>
              {st.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-bold text-foreground">
              <Clock className="w-3.5 h-3.5" /> {time}
            </span>
            {b.total_price != null && Number(b.total_price) > 0 && (
              <span className="font-extrabold text-emerald-700">{formatMKD(Number(b.total_price))}</span>
            )}
            {b.payment_status && b.payment_status !== "unpaid" && (
              <span className="text-[10px] font-bold uppercase text-primary">{b.payment_status}</span>
            )}
          </div>
          {(b.client_name || b.client_phone) && (
            <div className="mt-2 flex flex-wrap gap-2">
              {b.client_name && (
                <span className="inline-flex items-center gap-1 text-xs font-bold bg-secondary px-2.5 py-1 rounded-full">
                  <User className="w-3 h-3" /> {b.client_name}
                </span>
              )}
              {b.client_phone && (
                <a
                  href={`tel:${b.client_phone}`}
                  className="inline-flex items-center gap-1 text-xs font-bold bg-primary/10 text-primary px-2.5 py-1 rounded-full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Phone className="w-3 h-3" /> {b.client_phone}
                </a>
              )}
            </div>
          )}
          {b.notes && <p className="text-[11px] text-muted-foreground mt-2 italic line-clamp-2">"{b.notes}"</p>}
          {onStatusChange && b.status === "pending" && (
            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={() => onStatusChange(b.id, "approved")}
                className="flex-1 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-extrabold flex items-center justify-center gap-1 press-scale"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Aprovo
              </button>
              <button
                type="button"
                onClick={() => onStatusChange(b.id, "rejected")}
                className="flex-1 py-2 rounded-xl bg-secondary text-xs font-extrabold flex items-center justify-center gap-1 press-scale"
              >
                <XCircle className="w-3.5 h-3.5" /> Refuzo
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function enrichBookingsWithProfiles<T extends { user_id?: string }>(
  bookings: T[],
  profiles: Array<{ id: string; full_name: string | null; phone: string | null }>,
): (T & { client_name: string | null; client_phone: string | null })[] {
  const map = new Map(profiles.map((p) => [p.id, p]));
  return bookings.map((b) => {
    const p = b.user_id ? map.get(b.user_id) : undefined;
    return {
      ...b,
      client_name: p?.full_name ?? null,
      client_phone: p?.phone ?? null,
    };
  });
}
