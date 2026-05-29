import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Clock, MapPin, X, Check, ChevronRight, Sparkles, AlertCircle, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell } from "@/components/upio/MobileShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatMKD } from "@/lib/currency";
import { getPendingReservations, syncPendingReservations } from "@/lib/reservation-sync";
import { NotificationsBell } from "@/components/upio/NotificationsBell";

export const Route = createFileRoute("/bookings")({
  head: () => ({ meta: [{ title: "Rezervimet e mia — UPIO" }] }),
  component: Bookings,
});

const statusLabel: Record<string, { label: string; color: string; dot: string; icon: any }> = {
  pending: { label: "Në pritje", color: "bg-[oklch(0.97_0.04_80)] text-[oklch(0.45_0.18_70)]", dot: "bg-[oklch(0.78_0.16_80)]", icon: Clock },
  approved: { label: "Aprovuar", color: "bg-[oklch(0.96_0.06_150)] text-[oklch(0.4_0.16_150)]", dot: "bg-[oklch(0.68_0.16_150)]", icon: Check },
  completed: { label: "Përfunduar", color: "bg-secondary text-muted-foreground", dot: "bg-muted-foreground", icon: Check },
  cancelled: { label: "Anuluar", color: "bg-[oklch(0.97_0.04_25)] text-[oklch(0.5_0.2_25)]", dot: "bg-[oklch(0.62_0.22_25)]", icon: X },
  no_show: { label: "Mungesë", color: "bg-secondary text-muted-foreground", dot: "bg-muted-foreground", icon: AlertCircle },
  rejected: { label: "Refuzuar", color: "bg-[oklch(0.97_0.04_25)] text-[oklch(0.5_0.2_25)]", dot: "bg-[oklch(0.62_0.22_25)]", icon: X },
  rescheduled: { label: "Rikohëzuar", color: "bg-[oklch(0.97_0.04_80)] text-[oklch(0.45_0.18_70)]", dot: "bg-[oklch(0.78_0.16_80)]", icon: Clock },
};

function Bookings() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    await syncPendingReservations();
    const { data, error } = await supabase
      .from("bookings")
      .select("*, businesses(name,category,city,cover_url), services(name,price)")
      .eq("user_id", user.id)
      .order("booking_date", { ascending: false });
    if (error) toast.error(error.message);

    const pending = getPendingReservations()
      .filter((item) => item.user_id === user.id)
      .map((item) => ({
        ...item,
        id: item.id,
        businesses: null,
        services: null,
        status: item.status ?? "pending",
        total_price: item.total_price ?? null,
      }));

    setRows([...(data || []), ...pending]);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user]);

  const today = new Date().toISOString().slice(0, 10);
  const filtered = rows.filter((r) =>
    tab === "upcoming" ? r.booking_date >= today && r.status !== "cancelled" : r.booking_date < today || r.status === "cancelled" || r.status === "completed"
  );

  const cancel = async (id: string) => {
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Rezervimi u anulua");
    load();
  };

  if (authLoading) return <MobileShell><div className="text-center text-muted-foreground" style={{ paddingTop: "calc(var(--app-safe-top, 1.25rem) + 1rem)", paddingLeft: "1.25rem", paddingRight: "1.25rem", paddingBottom: "2.5rem" }}>Duke u ngarkuar…</div></MobileShell>;
  if (!user) return <MobileShell><div className="text-center" style={{ paddingTop: "calc(var(--app-safe-top, 1.25rem) + 1rem)", paddingLeft: "1.25rem", paddingRight: "1.25rem", paddingBottom: "2.5rem" }}><p className="mb-3">Hyr për të parë rezervimet.</p><Link to="/auth" className="text-primary font-bold">Hyr</Link></div></MobileShell>;

  return (
    <MobileShell hideBell>
      <header className="relative px-5 pb-3 app-safe-top">
        <div className="absolute inset-0 bg-gradient-mesh opacity-60 pointer-events-none" aria-hidden />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold tracking-widest uppercase text-primary mb-1">Axhenda jote</p>
            <h1 className="text-[26px] font-extrabold tracking-tight">Rezervimet e mia</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Ndiq dhe menaxho takimet e ardhshme</p>
          </div>
          <NotificationsBell variant="inline" />
        </div>
      </header>
      <div className="px-5 pt-3 bg-background/90 backdrop-blur-xl pb-3">
        <div className="glass hairline p-1 rounded-2xl flex shadow-xs">
          {(["upcoming","past"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2.5 text-sm font-extrabold rounded-xl transition-all ${tab === t ? "bg-foreground text-background shadow-glow" : "text-muted-foreground"}`}>
              {t === "upcoming" ? "Aktive" : "Të kaluara"}
            </button>
          ))}
        </div>
      </div>
      <div className="px-5 pt-4 space-y-3">
        {loading ? (
          [0,1,2].map((i) => <div key={i} className="h-36 rounded-[28px] bg-muted/60 animate-pulse" />)
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-primary-soft text-primary flex items-center justify-center mb-4">
              <CalendarDays className="w-9 h-9" />
            </div>
            <p className="font-extrabold text-base mb-1">{tab === "upcoming" ? "Asnjë rezervim aktiv" : "Ende pa histori"}</p>
            <p className="text-xs text-muted-foreground mb-5">Eksploro biznese dhe rezervo në sekonda.</p>
            <Link to="/search" className="inline-flex items-center gap-1.5 bg-gradient-primary text-primary-foreground text-sm font-bold px-5 py-3 rounded-full shadow-glow press-scale">
              <Sparkles className="w-4 h-4" /> Eksploro tani
            </Link>
          </div>
        ) : filtered.map((r) => {
          const st = statusLabel[r.status] || statusLabel.pending;
          const StIcon = st.icon;
          const dt = new Date(r.booking_date);
          const isToday = r.booking_date === today;
          const isTomorrow = r.booking_date === new Date(Date.now() + 86400000).toISOString().slice(0, 10);
          const dayLabel = isToday ? "Sot" : isTomorrow ? "Nesër" : dt.toLocaleDateString("sq-AL", { weekday: "short", day: "numeric", month: "short" });
          return (
            <div key={r.id} className="bg-card hairline rounded-[28px] overflow-hidden shadow-card animate-fade-in">
              <Link to="/business/$id" params={{ id: r.business_id }} className="flex gap-3 p-3 press-scale tap-highlight-none">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden shrink-0 bg-gradient-primary">
                  {r.businesses?.cover_url && (
                    <img src={r.businesses.cover_url} alt={r.businesses?.name} className="absolute inset-0 w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5">
                    <p className="text-white text-[10px] font-extrabold leading-none uppercase tracking-wide">{dayLabel}</p>
                    <p className="text-white text-sm font-extrabold leading-tight">{r.booking_time?.slice(0,5)}</p>
                  </div>
                </div>
                <div className="flex-1 min-w-0 py-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${st.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} /> {st.label}
                    </span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                  <h3 className="font-extrabold text-[15px] leading-tight tracking-tight truncate">{r.businesses?.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{r.services?.name}</p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-1.5">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{r.businesses?.city}</span>
                    {r.total_price != null && <span className="font-extrabold text-foreground">· {formatMKD(Number(r.total_price))}</span>}
                  </div>
                </div>
              </Link>
              {tab === "upcoming" && (r.status === "pending" || r.status === "approved") && (
                <div className="grid grid-cols-2 border-t border-border">
                  <Link to="/inbox" className="py-3 text-xs font-extrabold flex items-center justify-center gap-1.5 text-foreground border-r border-border press-scale tap-highlight-none">
                    <MessageCircle className="w-3.5 h-3.5" /> Kontakto
                  </Link>
                  <button onClick={() => cancel(r.id)} className="py-3 text-xs font-extrabold text-destructive flex items-center justify-center gap-1.5">
                    <X className="w-3.5 h-3.5" /> Anulo
                  </button>
                </div>
              )}
              {tab === "past" && r.status === "completed" && (
                <Link to="/business/$id" params={{ id: r.business_id }} className="block w-full py-3 border-t border-border text-xs font-extrabold text-primary text-center press-scale tap-highlight-none">
                  Rezervo përsëri →
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </MobileShell>
  );
}
