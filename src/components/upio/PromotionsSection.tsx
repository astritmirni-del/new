import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Promotion = {
  id: string;
  business_id: string | null;
  title: string;
  description: string | null;
  discount_percent: number;
  is_active: boolean;
  ends_at: string;
  created_at: string;
};

export function PromotionsSection() {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);

  const loadPromos = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("promotions")
      .select("*")
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(10);
    setPromos((data ?? []) as Promotion[]);
    setLoading(false);
  };

  useEffect(() => { void loadPromos(); }, []);

  return (
    <section className="px-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Çfarë po ofrojmë sot</h2>
          <p className="text-xs text-muted-foreground mt-1">Ofertat kryesore, të përzgjedhura sipas trendit dhe shijes tënde.</p>
        </div>
        <Link to="/deals" className="text-xs font-bold text-primary">Të gjitha →</Link>
      </div>
      {loading ? (
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1 snap-x snap-mandatory">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 min-w-[240px] rounded-3xl bg-muted/60 animate-pulse flex-shrink-0" />
          ))}
        </div>
      ) : promos.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-2xl p-6 text-center">
          <p className="font-bold text-sm">Asnjë promocion aktiv</p>
          <p className="text-xs text-muted-foreground mt-1">Sapo të ketë oferta të reja, do të shfaqen këtu.</p>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1 snap-x snap-mandatory">
          {promos.map((p) => (
            <Link key={p.id} to="/deals" className="min-w-[240px] rounded-[24px] overflow-hidden shadow-card snap-center transition-transform duration-300 hover:-translate-y-1 bg-gradient-primary flex-shrink-0">
              <div className="relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 h-44 flex items-end">
                <div className="absolute inset-0 bg-gradient-to-tr from-black/70 via-black/20 to-transparent" />
                <div className="relative p-4 w-full">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-white/15 backdrop-blur-md text-white px-2 py-1 rounded-full mb-2">
                    -{p.discount_percent}%
                  </span>
                  <h3 className="text-sm font-extrabold text-white mb-1 leading-snug line-clamp-2">{p.title}</h3>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
