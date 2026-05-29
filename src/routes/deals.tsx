import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Sparkles, Tag, Clock } from "lucide-react";
import { MobileShell } from "@/components/upio/MobileShell";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/deals")({
  head: () => ({ meta: [
    { title: "Oferta speciale — UPIO" },
    { name: "description", content: "Zbritjet dhe ofertat aktive te bizneset partnere në UPIO." },
  ] }),
  component: DealsPage,
});

type Promo = {
  id: string; title: string; description: string | null; discount_percent: number;
  image_url: string | null; ends_at: string; business_id: string | null;
};
type BizLite = { id: string; name: string; city: string; cover_url: string | null };

function DealsPage() {
  const [deals, setDeals] = useState<Promo[]>([]);
  const [bizMap, setBizMap] = useState<Record<string, BizLite>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: pr } = await supabase
        .from("promotions")
        .select("id,title,description,discount_percent,image_url,ends_at,business_id")
        .eq("is_active", true)
        .gte("ends_at", new Date().toISOString())
        .order("ends_at", { ascending: true });
      const promos = (pr ?? []) as Promo[];
      const ids = Array.from(new Set(promos.map((p) => p.business_id).filter(Boolean))) as string[];
      let map: Record<string, BizLite> = {};
      if (ids.length) {
        const { data: biz } = await supabase
          .from("businesses")
          .select("id,name,city,cover_url")
          .in("id", ids);
        for (const b of (biz ?? []) as BizLite[]) map[b.id] = b;
      }
      if (!mounted) return;
      setDeals(promos);
      setBizMap(map);
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <MobileShell>
      <header className="px-5 pb-4 flex items-center gap-3 app-safe-top">
        <Link to="/" className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-extrabold flex items-center gap-2"><Sparkles className="w-5 h-5 text-primary" /> Oferta speciale</h1>
          <p className="text-xs text-muted-foreground">{loading ? "Duke ngarkuar..." : `${deals.length} oferta aktive`}</p>
        </div>
      </header>

      <div className="px-5 pb-8 space-y-3">
        {!loading && deals.length === 0 && (
          <div className="text-center py-16">
            <Tag className="w-10 h-10 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Asnjë ofertë aktive për momentin.</p>
          </div>
        )}
        {deals.map((d) => {
          const biz = d.business_id ? bizMap[d.business_id] : undefined;
          const cover = d.image_url || biz?.cover_url || `https://picsum.photos/seed/${d.id}/800/400`;
          const days = Math.max(0, Math.ceil((new Date(d.ends_at).getTime() - Date.now()) / 86400000));
          const inner = (
            <article className="bg-card border border-border rounded-3xl overflow-hidden shadow-soft press-scale">
              <div className="relative aspect-[16/9] overflow-hidden">
                <img src={cover} alt={d.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent" />
                <div className="absolute top-3 right-3 bg-gradient-vip text-white text-xs font-extrabold px-3 py-1.5 rounded-full shadow-soft">
                  −{d.discount_percent}%
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <p className="text-base font-extrabold leading-tight">{d.title}</p>
                  {biz && <p className="text-[11px] opacity-90">{biz.name} · {biz.city}</p>}
                </div>
              </div>
              <div className="p-3.5">
                {d.description && <p className="text-xs text-foreground/80 line-clamp-2 mb-2">{d.description}</p>}
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Përfundon për {days} ditë
                </p>
              </div>
            </article>
          );
          return d.business_id
            ? <Link key={d.id} to="/business/$id" params={{ id: d.business_id }}>{inner}</Link>
            : <div key={d.id}>{inner}</div>;
        })}
      </div>
    </MobileShell>
  );
}