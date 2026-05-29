import { useMemo } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Calendar, DollarSign, CheckCircle2, XCircle, UserX, Clock } from "lucide-react";
import { formatMKD } from "@/lib/currency";

type Booking = {
  id: string;
  booking_date: string;
  status: string;
  total_price: number | null;
  service_id: string | null;
  business_id: string;
};
type Service = { id: string; name: string };

const STATUS_COLORS: Record<string, string> = {
  completed: "oklch(0.65 0.16 165)",
  approved: "oklch(0.62 0.16 195)",
  pending: "oklch(0.78 0.16 80)",
  cancelled: "oklch(0.62 0.20 25)",
  rejected: "oklch(0.55 0.18 25)",
  no_show: "oklch(0.55 0.02 250)",
};

function startOfDay(d: Date): Date { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function fmt(d: Date): string { return d.toLocaleDateString("sq-AL", { day: "2-digit", month: "short" }); }

export function BusinessAnalytics({ bookings, services }: { bookings: Booking[]; services: Service[] }) {
  const stats = useMemo(() => {
    const completed = bookings.filter((b) => b.status === "completed");
    const cancelled = bookings.filter((b) => b.status === "cancelled" || b.status === "rejected");
    const noShow = bookings.filter((b) => b.status === "no_show");
    const pending = bookings.filter((b) => b.status === "pending");
    const revenue = completed.reduce((s, b) => s + Number(b.total_price ?? 0), 0);
    return { total: bookings.length, completed: completed.length, cancelled: cancelled.length, noShow: noShow.length, pending: pending.length, revenue };
  }, [bookings]);

  // Last 14 days bookings + revenue trend
  const trend = useMemo(() => {
    const days: { date: string; bookings: number; revenue: number }[] = [];
    const today = startOfDay(new Date());
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayBookings = bookings.filter((b) => b.booking_date === key);
      const rev = dayBookings.filter((b) => b.status === "completed").reduce((s, b) => s + Number(b.total_price ?? 0), 0);
      days.push({ date: fmt(d), bookings: dayBookings.length, revenue: Math.round(rev) });
    }
    return days;
  }, [bookings]);

  // Top services
  const topServices = useMemo(() => {
    const map: Record<string, { name: string; count: number; revenue: number }> = {};
    for (const b of bookings) {
      if (!b.service_id) continue;
      const svc = services.find((s) => s.id === b.service_id);
      if (!svc) continue;
      map[b.service_id] ??= { name: svc.name, count: 0, revenue: 0 };
      map[b.service_id].count++;
      if (b.status === "completed") map[b.service_id].revenue += Number(b.total_price ?? 0);
    }
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [bookings, services]);

  // Status distribution
  const statusDist = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of bookings) counts[b.status] = (counts[b.status] ?? 0) + 1;
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [bookings]);

  if (bookings.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-8 text-center shadow-soft">
        <TrendingUp className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Ende pa të dhëna analitike. Statistikat shfaqen pas rezervimit të parë.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-2">
        <KpiCard icon={Calendar} label="Rezervime" value={stats.total.toString()} tone="primary" />
        <KpiCard icon={DollarSign} label="Të ardhura" value={formatMKD(Math.round(stats.revenue), 0)} tone="success" />
        <KpiCard icon={CheckCircle2} label="Të kompletuara" value={stats.completed.toString()} tone="success" />
        <KpiCard icon={Clock} label="Në pritje" value={stats.pending.toString()} tone="warn" />
        <KpiCard icon={XCircle} label="Të anuluara" value={stats.cancelled.toString()} tone="danger" />
        <KpiCard icon={UserX} label="No-show" value={stats.noShow.toString()} tone="muted" />
      </div>

      {/* Trend */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-soft">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Rezervime · 14 ditë</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 250)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              <Line type="monotone" dataKey="bookings" stroke="oklch(0.62 0.16 195)" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Revenue */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-soft">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Të ardhura · 14 ditë</p>
        <div className="h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.005 250)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{ borderRadius: 12, fontSize: 12 }}
                formatter={(v) => [formatMKD(Number(v ?? 0), 0), "Të ardhura"]}
              />
              <Bar dataKey="revenue" fill="oklch(0.65 0.16 165)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top services + status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-soft">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Shërbimet më popullore</p>
          {topServices.length === 0 ? (
            <p className="text-xs text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2">
              {topServices.map((s, i) => (
                <li key={s.name} className="flex items-center gap-2 text-sm">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold flex items-center justify-center">{i + 1}</span>
                  <span className="flex-1 truncate font-semibold">{s.name}</span>
                  <span className="text-xs text-muted-foreground">{s.count}×</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-soft">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Shpërndarja sipas statusit</p>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusDist} dataKey="value" nameKey="name" innerRadius={32} outerRadius={56}>
                  {statusDist.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? "oklch(0.7 0.05 250)"} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-1">
            {statusDist.map((s) => (
              <span key={s.name} className="text-[10px] flex items-center gap-1 bg-secondary px-2 py-0.5 rounded-full">
                <span className="w-2 h-2 rounded-full" style={{ background: STATUS_COLORS[s.name] ?? "#888" }} />
                {s.name} · {s.value}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, tone }: { icon: any; label: string; value: string; tone: "primary" | "success" | "warn" | "danger" | "muted" }) {
  const map: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-emerald-500/15 text-emerald-600",
    warn: "bg-amber-500/15 text-amber-600",
    danger: "bg-rose-500/15 text-rose-600",
    muted: "bg-zinc-500/15 text-zinc-600",
  };
  return (
    <div className="bg-card border border-border rounded-2xl p-3 shadow-soft">
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${map[tone]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-lg font-extrabold leading-tight">{value}</p>
    </div>
  );
}