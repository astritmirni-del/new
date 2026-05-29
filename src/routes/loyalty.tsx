import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Sparkles, TrendingUp, Gift } from "lucide-react";
import { MobileShell } from "@/components/upio/MobileShell";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/loyalty")({
  head: () => ({ meta: [{ title: "Pikët e mia — UPIO" }] }),
  component: LoyaltyPage,
});

type Account = { points_balance: number; lifetime_points: number };
type Tx = { id: string; points: number; type: string; description: string | null; created_at: string };

function LoyaltyPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | null>(null);
  const [tx, setTx] = useState<Tx[]>([]);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase.from("loyalty_accounts").select("points_balance,lifetime_points").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setAccount(data as Account | null));
    supabase.from("loyalty_transactions").select("id,points,type,description,created_at").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(50)
      .then(({ data }) => setTx((data ?? []) as Tx[]));
  }, [user]);

  const balance = account?.points_balance ?? 0;
  const lifetime = account?.lifetime_points ?? 0;

  return (
    <MobileShell>
      <header className="px-5 pb-4 flex items-center gap-3 app-safe-top">
        <Link to="/profile" className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="text-xl font-extrabold">Pikët e mia</h1>
      </header>

      <div className="mx-5 p-5 rounded-3xl bg-gradient-hero text-primary-foreground shadow-glow relative overflow-hidden mb-5">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
        <Sparkles className="w-6 h-6 mb-2" />
        <p className="text-xs uppercase tracking-wider opacity-80">Bilanci aktual</p>
        <p className="text-4xl font-extrabold mt-1">{balance.toLocaleString()}</p>
        <p className="text-xs opacity-90 mt-1">pikë</p>
        <div className="mt-3 pt-3 border-t border-white/20 flex items-center gap-2 text-xs">
          <TrendingUp className="w-3.5 h-3.5" /> Gjithsej të fituara: <span className="font-extrabold">{lifetime.toLocaleString()}</span>
        </div>
      </div>

      <section className="px-5 mb-6">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Si funksionon</h3>
        <div className="bg-card border border-border rounded-2xl p-4 shadow-soft text-sm space-y-2">
          <div className="flex items-start gap-2"><Gift className="w-4 h-4 text-primary mt-0.5 shrink-0" /><span>Fito pikë automatikisht pas çdo rezervimi të kompletuar te bizneset që mbështesin loyalty.</span></div>
          <div className="flex items-start gap-2"><Sparkles className="w-4 h-4 text-primary mt-0.5 shrink-0" /><span>Norma e cashback-ut varion sipas biznesit (zakonisht 3–10%).</span></div>
        </div>
      </section>

      <section className="px-5 mb-6">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">Historiku</h3>
        {tx.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-6 text-center shadow-soft">
            <p className="text-sm text-muted-foreground">Ende pa transaksione.</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl divide-y divide-border shadow-soft overflow-hidden">
            {tx.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${t.points >= 0 ? "bg-emerald-500/15 text-emerald-600" : "bg-rose-500/15 text-rose-600"}`}>
                  {t.points >= 0 ? "+" : ""}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{t.description ?? t.type}</p>
                  <p className="text-[11px] text-muted-foreground">{new Date(t.created_at).toLocaleDateString("sq-AL")}</p>
                </div>
                <p className={`text-sm font-extrabold ${t.points >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                  {t.points >= 0 ? "+" : ""}{t.points}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </MobileShell>
  );
}