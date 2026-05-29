import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalIcon } from "lucide-react";

type BusyBooking = {
  id: string;
  booking_date: string;
  booking_time: string;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled" | "no_show" | "rescheduled";
};

type BlockedTime = {
  id: string;
  start_time: string;
  end_time: string;
  reason: string;
  is_break: boolean;
};

type TimeSlot = (BusyBooking | BlockedTime) & { type: "booking" | "blocked" };

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function startOfWeek(d: Date): Date {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

const STATUS_COLORS: Record<string, { dot: string; bg: string; label: string }> = {
  pending: { dot: "bg-amber-500", bg: "bg-amber-50 border-amber-200", label: "Në pritje" },
  approved: { dot: "bg-emerald-500", bg: "bg-emerald-50 border-emerald-200", label: "Konfirmuar" },
  completed: { dot: "bg-sky-500", bg: "bg-sky-50 border-sky-200", label: "Përfunduar" },
  cancelled: { dot: "bg-gray-400", bg: "bg-gray-50 border-gray-200", label: "Anuluar" },
  rejected: { dot: "bg-red-500", bg: "bg-red-50 border-red-200", label: "Refuzuar" },
  no_show: { dot: "bg-zinc-500", bg: "bg-zinc-50 border-zinc-200", label: "No-show" },
  rescheduled: { dot: "bg-violet-500", bg: "bg-violet-50 border-violet-200", label: "Riprogramuar" },
};

interface Props {
  bookings: BusyBooking[];
  blockedTimes?: BlockedTime[];
}

export function BusyTimesCalendar({ bookings, blockedTimes = [] }: Props) {
  const [view, setView] = useState<"day" | "week">("week");
  const [anchor, setAnchor] = useState<Date>(new Date());
  const [statusFilter, setStatusFilter] = useState<"all" | "active">("active");

  const days = useMemo(() => {
    if (view === "day") return [anchor];
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [view, anchor]);

  // Filter bookings: show only non-cancelled, non-rejected
  const filteredBookings = useMemo(() => {
    let arr = bookings;
    if (statusFilter === "active") {
      arr = arr.filter((b) => !["cancelled", "rejected", "no_show"].includes(b.status));
    }
    return arr;
  }, [bookings, statusFilter]);

  const grouped = useMemo(() => {
    const m: Record<string, (BusyBooking & { type: "booking" })[]> = {};
    
    // Add bookings
    for (const b of filteredBookings) {
      (m[b.booking_date] ??= []).push({ ...b, type: "booking" });
    }
    
    // Add blocked times
    for (const bt of blockedTimes) {
      const startDate = new Date(bt.start_time);
      const dateStr = fmtDate(startDate);
      const timeStr = `${startDate.getHours().toString().padStart(2, "0")}:${startDate.getMinutes().toString().padStart(2, "0")}`;
      (m[dateStr] ??= []).push({
        id: bt.id,
        booking_date: dateStr,
        booking_time: timeStr,
        status: "cancelled" as const, // Won't be filtered
        type: "booking",
      } as any);
    }
    
    // Sort by time
    Object.values(m).forEach((arr) =>
      arr.sort((a, b) => a.booking_time.localeCompare(b.booking_time))
    );
    return m;
  }, [filteredBookings, blockedTimes]);

  const rangeStats = useMemo(() => {
    const inRange = filteredBookings.filter((b) =>
      days.some((d) => fmtDate(d) === b.booking_date)
    );
    const blockedInRange = blockedTimes.filter((bt) =>
      days.some((d) => fmtDate(d) === fmtDate(new Date(bt.start_time)))
    );
    return {
      total: inRange.length + blockedInRange.length,
      active: inRange.filter((b) => b.status === "approved").length,
      pending: inRange.filter((b) => b.status === "pending").length,
    };
  }, [filteredBookings, blockedTimes, days]);

  const label =
    view === "day"
      ? anchor.toLocaleDateString("sq-AL", {
          weekday: "long",
          day: "2-digit",
          month: "long",
        })
      : `${days[0].toLocaleDateString("sq-AL", {
          day: "2-digit",
          month: "short",
        })} – ${days[6].toLocaleDateString("sq-AL", {
          day: "2-digit",
          month: "short",
        })}`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-lg font-bold mb-1">Orë të Zëna (Busy Times)</h3>
        <p className="text-sm text-muted-foreground">
          Shiko cilat periudha janë të zëna (emri i klientit dhe shërbimi janë privatë)
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 bg-card border border-border rounded-2xl p-2">
        <button
          onClick={() =>
            setAnchor(addDays(anchor, view === "day" ? -1 : -7))
          }
          className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 text-center min-w-0">
          <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wide">
            {view === "day" ? "Ditë" : "Javë"}
          </p>
          <p className="text-sm font-extrabold capitalize leading-tight truncate">
            {label}
          </p>
        </div>

        <button
          onClick={() =>
            setAnchor(addDays(anchor, view === "day" ? 1 : 7))
          }
          className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="inline-flex bg-secondary rounded-full p-0.5">
          {(["day", "week"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold transition ${
                view === v
                  ? "bg-card shadow-sm text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {v === "day" ? "Ditë" : "Javë"}
            </button>
          ))}
        </div>

        <button
          onClick={() => setAnchor(new Date())}
          className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold hover:bg-primary/20 flex items-center gap-1"
        >
          <CalIcon className="w-3 h-3" /> Sot
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-border bg-card px-3 py-2">
          <p className="text-sm font-extrabold">{rangeStats.total}</p>
          <p className="text-[9px] font-bold text-muted-foreground uppercase">
            Zënë
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
          <p className="text-sm font-extrabold text-emerald-700">
            {rangeStats.active}
          </p>
          <p className="text-[9px] font-bold text-emerald-600 uppercase">
            Konfirmuar
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-sm font-extrabold text-amber-700">
            {rangeStats.pending}
          </p>
          <p className="text-[9px] font-bold text-amber-600 uppercase">
            Pritje
          </p>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex gap-2">
        <button
          onClick={() => setStatusFilter("active")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            statusFilter === "active"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground hover:bg-secondary/80"
          }`}
        >
          Aktive
        </button>
        <button
          onClick={() => setStatusFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            statusFilter === "all"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground hover:bg-secondary/80"
          }`}
        >
          Të gjitha
        </button>
      </div>

      {/* Calendar grid */}
      <div
        className={`grid gap-2 ${
          view === "day"
            ? "grid-cols-1"
            : "grid-cols-1 sm:grid-cols-7"
        }`}
      >
        {days.map((d) => {
          const key = fmtDate(d);
          const items = grouped[key] ?? [];
          const isToday = key === fmtDate(new Date());

          return (
            <div
              key={key}
              className={`rounded-2xl border p-3 min-h-[100px] ${
                isToday
                  ? "border-primary/50 bg-primary/5"
                  : "border-border bg-card"
              }`}
            >
              {/* Date header */}
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
                  {d.toLocaleDateString("sq-AL", { weekday: "short" })}
                </p>
                <p
                  className={`text-sm font-extrabold ${
                    isToday ? "text-primary" : ""
                  }`}
                >
                  {d.getDate()}
                </p>
              </div>

              {/* Time slots */}
              {items.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-xs text-muted-foreground">
                    Asnjë rezervim
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {items.map((b) => {
                    // Check if it's a blocked time by looking for the type property or if it's from blockedTimes
                    const isBlockedTime = !bookings.some(book => book.id === b.id);
                    
                    if (isBlockedTime) {
                      // This is a blocked time
                      const blockedTimeData = blockedTimes.find(bt => bt.id === b.id);
                      return (
                        <div
                          key={b.id}
                          className="rounded-lg border px-2 py-1.5 bg-red-50 border-red-200"
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-500" />
                            <span className="text-sm font-bold text-foreground">
                              {b.booking_time.slice(0, 5)}
                            </span>
                            <span className="text-xs font-medium text-muted-foreground ml-auto">
                              🔒 {blockedTimeData?.reason || "Bllokuar"}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    
                    // Regular booking
                    const colors = STATUS_COLORS[b.status] || STATUS_COLORS.pending;
                    return (
                      <div
                        key={b.id}
                        className={`rounded-lg border px-2 py-1.5 ${colors.bg}`}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-2 h-2 rounded-full ${colors.dot}`}
                          />
                          <span className="text-sm font-bold text-foreground">
                            {b.booking_time.slice(0, 5)}
                          </span>
                          <span className="text-xs font-medium text-muted-foreground ml-auto">
                            {colors.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {filteredBookings.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center">
          <p className="text-muted-foreground">Nuk ka rezervime në këtë periudhë</p>
        </div>
      )}
    </div>
  );
}
