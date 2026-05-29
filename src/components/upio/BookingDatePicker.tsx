import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MAX_MONTHS_AHEAD = 36;

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

interface Props {
  value: Date;
  onChange: (d: Date) => void;
}

export function BookingDatePicker({ value, onChange }: Props) {
  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  const maxDate = useMemo(() => addMonths(startOfMonth(today), MAX_MONTHS_AHEAD), [today]);
  const [monthAnchor, setMonthAnchor] = useState(() => startOfMonth(value));

  const canPrev = monthAnchor > startOfMonth(today);
  const canNext = addMonths(monthAnchor, 1) <= maxDate;

  const cells = useMemo(() => {
    const first = startOfMonth(monthAnchor);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const items: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < startPad; i++) items.push({ date: null, key: `e-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(first.getFullYear(), first.getMonth(), d);
      items.push({ date, key: fmtDate(date) });
    }
    return items;
  }, [monthAnchor]);

  const monthLabel = monthAnchor.toLocaleDateString("sq-AL", { month: "long", year: "numeric" });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => canPrev && setMonthAnchor((m) => addMonths(m, -1))}
          className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center disabled:opacity-30 press-scale"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="text-sm font-extrabold capitalize flex-1 text-center" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          {monthLabel}
        </p>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => canNext && setMonthAnchor((m) => addMonths(m, 1))}
          className="w-9 h-9 rounded-full bg-card border border-border flex items-center justify-center disabled:opacity-30 press-scale"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-muted-foreground">
        {["Hë", "Ma", "Më", "En", "Pr", "Sh", "Di"].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map(({ date, key }) => {
          if (!date) return <div key={key} className="aspect-square" />;
          const disabled = date < today || date > maxDate;
          const active = sameDay(date, value);
          const isToday = sameDay(date, today);
          return (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => onChange(date)}
              className={`aspect-square rounded-xl text-sm font-extrabold border transition press-scale ${
                disabled
                  ? "opacity-30 cursor-not-allowed border-transparent"
                  : active
                    ? "bg-foreground text-background border-foreground shadow-pop"
                    : isToday
                      ? "bg-primary-soft border-primary text-foreground"
                      : "bg-card border-border hover:border-primary"
              }`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      <p className="text-[10px] text-muted-foreground text-center">
        Rezervime deri në {maxDate.toLocaleDateString("sq-AL", { month: "long", year: "numeric" })} (3 vite)
      </p>
    </div>
  );
}

export { fmtDate as bookingFmtDate };
