import { useMemo, useState } from "react";
import {
  BarChart3, Settings, Headphones, Save, Loader2, MessageSquare,
  TrendingUp, Building2, Calendar, Star,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";

type PlatformSetting = { key: string; value: unknown; description?: string | null };
type NotifTemplate = { id: string; slug: string; name: string; subject: string | null; body: string };
type Ticket = {
  id: string;
  subject: string;
  message: string;
  status: string;
  priority?: string | null;
  user_id: string;
  created_at: string;
};
type Biz = { id: string; name: string; status: string };
type BookingRow = { id: string; status: string; total_price?: number | null; booking_date: string };
type Review = { id: string; rating: number };

export function AdminSettingsSection({
  settings,
  templates,
  onRefresh,
}: {
  settings: PlatformSetting[];
  templates: NotifTemplate[];
  onRefresh: () => void;
}) {
  const [vals, setVals] = useState<Record<string, string>>(() =>
    Object.fromEntries(settings.map((s) => [s.key, JSON.stringify(s.value ?? "")])),
  );
  const [busy, setBusy] = useState<string | null>(null);

  const defaults = [
    { key: "maintenance_mode", desc: "Mban platformën në modalitet mirëmbajtjeje", def: "false" },
    { key: "max_bookings_per_day", desc: "Kufi i rezervimeve për përdorues (0 = pa kufi)", def: "10" },
    { key: "default_commission_percent", desc: "Komisioni fillestar për biznese të reja", def: "8" },
    { key: "support_email", desc: "Email i dukshëm për suport", def: '"support@upio.app"' },
    { key: "require_email_verification", desc: "Kërko email të verifikuar për rezervim", def: "false" },
  ];

  const merged = useMemo(() => {
    const keys = new Set([...defaults.map((d) => d.key), ...settings.map((s) => s.key)]);
    return Array.from(keys).map((key) => {
      const ex = settings.find((s) => s.key === key);
      const def = defaults.find((d) => d.key === key);
      return {
        key,
        description: ex?.description ?? def?.desc ?? "",
        value: vals[key] ?? (ex ? JSON.stringify(ex.value) : def?.def ?? '""'),
      };
    });
  }, [settings, vals]);

  const save = async (key: string) => {
    setBusy(key);
    let parsed: unknown = vals[key];
    try {
      parsed = JSON.parse(vals[key]);
    } catch {
      parsed = vals[key];
    }
    const { error } = await supabase
      .from("platform_settings")
      .upsert({ key, value: parsed as never, description: merged.find((m) => m.key === key)?.description }, { onConflict: "key" });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(`U ruajt: ${key}`);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-extrabold flex items-center gap-2">
        <Settings className="w-5 h-5 text-primary" /> Cilësime të Platformës
      </h3>
      <div className="bg-card rounded-2xl border p-4 space-y-3">
        {merged.map((row) => (
          <div key={row.key} className="border-b border-border last:border-0 pb-3 last:pb-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{row.key}</p>
            <p className="text-[11px] text-muted-foreground mb-2">{row.description}</p>
            <div className="flex gap-2">
              <input
                value={vals[row.key] ?? row.value}
                onChange={(e) => setVals((v) => ({ ...v, [row.key]: e.target.value }))}
                className="flex-1 h-10 px-3 rounded-xl border text-sm font-mono"
              />
              <button
                type="button"
                disabled={busy === row.key}
                onClick={() => void save(row.key)}
                className="h-10 px-3 rounded-xl bg-foreground text-background text-xs font-bold flex items-center gap-1"
              >
                {busy === row.key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Ruaj
              </button>
            </div>
          </div>
        ))}
      </div>
      {templates.length > 0 && (
        <div className="bg-card rounded-2xl border p-4">
          <h4 className="font-extrabold text-sm mb-2">Template njoftimesh ({templates.length})</h4>
          <ul className="space-y-2 max-h-48 overflow-y-auto">
            {templates.slice(0, 8).map((t) => (
              <li key={t.id} className="text-xs p-2 rounded-lg bg-secondary">
                <span className="font-bold">{t.slug}</span> — {t.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function AdminAnalyticsSection({
  businesses,
  bookings,
  reviews,
}: {
  businesses: Biz[];
  bookings: BookingRow[];
  reviews: Review[];
}) {
  const stats = useMemo(() => {
    const approved = businesses.filter((b) => b.status === "approved").length;
    const pending = businesses.filter((b) => b.status === "pending").length;
    const revenue = bookings
      .filter((b) => b.status === "completed")
      .reduce((s, b) => s + Number(b.total_price ?? 0), 0);
    const byStatus: Record<string, number> = {};
    bookings.forEach((b) => { byStatus[b.status] = (byStatus[b.status] ?? 0) + 1; });
    const avgRating =
      reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    const last7 = bookings.filter((b) => {
      const d = new Date(b.booking_date);
      const week = new Date();
      week.setDate(week.getDate() - 7);
      return d >= week;
    }).length;
    return { approved, pending, revenue, byStatus, avgRating, last7, total: bookings.length };
  }, [businesses, bookings, reviews]);

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-extrabold flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-primary" /> Analytika dhe Raportet
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Building2} label="Biznese aktive" value={String(stats.approved)} />
        <StatCard icon={Calendar} label="Rezervime (7 ditë)" value={String(stats.last7)} />
        <StatCard icon={TrendingUp} label="Të ardhura" value={formatMKD(stats.revenue, 0)} />
        <StatCard icon={Star} label="Vlerësim mesatar" value={stats.avgRating.toFixed(1)} />
      </div>
      <div className="bg-card rounded-2xl border p-4">
        <h4 className="font-extrabold text-sm mb-3">Rezervime sipas statusit</h4>
        <div className="space-y-2">
          {Object.entries(stats.byStatus).map(([status, count]) => (
            <div key={status} className="flex items-center gap-2">
              <span className="text-xs font-bold w-24 capitalize">{status}</span>
              <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${stats.total ? (count / stats.total) * 100 : 0}%` }}
                />
              </div>
              <span className="text-xs font-extrabold w-8 text-right">{count}</span>
            </div>
          ))}
        </div>
        {stats.pending > 0 && (
          <p className="text-xs text-amber-700 mt-3 font-bold">{stats.pending} biznese në pritje aprovimi</p>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Building2; label: string; value: string }) {
  return (
    <div className="bg-card border rounded-2xl p-4 shadow-soft">
      <Icon className="w-5 h-5 text-primary mb-2" />
      <p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p>
      <p className="text-xl font-black mt-0.5">{value}</p>
    </div>
  );
}

export function AdminSupportSection({
  tickets,
  onRefresh,
}: {
  tickets: Ticket[];
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);

  const updateStatus = async (id: string, status: string) => {
    setBusy(id);
    const { error } = await supabase.from("support_tickets").update({ status }).eq("id", id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Statusi u përditësua");
    onRefresh();
  };

  const open = tickets.filter((t) => t.status === "open" || t.status === "pending");
  const closed = tickets.filter((t) => t.status === "closed" || t.status === "resolved");

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-extrabold flex items-center gap-2">
        <Headphones className="w-5 h-5 text-primary" /> Support & Tickets
      </h3>
      <div className="flex gap-3 text-sm font-bold">
        <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-800">{open.length} të hapura</span>
        <span className="px-3 py-1 rounded-full bg-secondary">{closed.length} të mbyllura</span>
      </div>
      {tickets.length === 0 ? (
        <p className="text-muted-foreground text-sm">Asnjë ticket ende.</p>
      ) : (
        <ul className="space-y-2">
          {tickets.map((t) => (
            <li key={t.id} className="bg-card border rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-sm flex items-center gap-1">
                    <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                    {t.subject}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-2">
                    {new Date(t.created_at).toLocaleString("sq-AL")} · {t.status}
                  </p>
                </div>
                <select
                  value={t.status}
                  disabled={busy === t.id}
                  onChange={(e) => void updateStatus(t.id, e.target.value)}
                  className="text-xs font-bold border rounded-lg px-2 py-1"
                >
                  <option value="open">Hapur</option>
                  <option value="pending">Në punë</option>
                  <option value="resolved">Zgjidhur</option>
                  <option value="closed">Mbyllur</option>
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
