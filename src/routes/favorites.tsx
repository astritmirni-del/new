import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Heart, Loader2, Trash2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BusinessCard } from "@/components/upio/BusinessCard";
import { MobileShell } from "@/components/upio/MobileShell";
import type { DbBusiness } from "@/hooks/useBusinesses";
import { toast } from "sonner";

export const Route = createFileRoute("/favorites")({
  head: () => ({ meta: [{ title: "Të preferuarat — UPIO" }] }),
  component: FavoritesPage,
});

function FavoritesPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Array<{ favId: string; biz: DbBusiness }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data: favs } = await supabase
        .from("user_favorites")
        .select("id,business_id")
        .eq("user_id", user.id);
      const ids = (favs ?? []).map((f) => f.business_id);
      if (!ids.length) { setItems([]); setLoading(false); return; }
      const { data: biz } = await supabase
        .from("businesses").select("*").in("id", ids).in("status", ["approved", "active"]);
      const map = new Map((biz ?? []).map((b: any) => [b.id, b]));
      const merged = (favs ?? [])
        .map((f) => ({ favId: f.id, biz: map.get(f.business_id) as DbBusiness | undefined }))
        .filter((x): x is { favId: string; biz: DbBusiness } => Boolean(x.biz));
      setItems(merged);
      setLoading(false);
    })();
  }, [user, authLoading, navigate]);

  const remove = async (favId: string) => {
    const { error } = await supabase.from("user_favorites").delete().eq("id", favId);
    if (error) return toast.error(error.message);
    setItems((prev) => prev.filter((x) => x.favId !== favId));
    toast.success("U hoq nga të preferuarat");
  };

  if (authLoading || loading) {
    return <div className="min-h-[100svh] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <MobileShell>
      <div className="max-w-[480px] mx-auto">
        <header className="sticky top-0 z-20 glass hairline px-5 py-3 flex items-center gap-3 app-safe-top-tight">
          <Link to="/profile" className="w-10 h-10 rounded-2xl bg-card hairline flex items-center justify-center press-scale"><ArrowLeft className="w-5 h-5" /></Link>
          <h1 className="flex-1 text-base font-extrabold tracking-tight">Të preferuarat</h1>
          <span className="text-[10px] font-extrabold bg-primary text-primary-foreground px-2.5 py-1 rounded-full shadow-xs">{items.length}</span>
        </header>

        <div className="relative px-5 pt-6 pb-3">
          <div className="absolute inset-0 bg-gradient-mesh opacity-50 pointer-events-none" aria-hidden />
          <div className="relative">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[oklch(0.72_0.22_25)] to-[oklch(0.62_0.22_15)] text-white flex items-center justify-center shadow-glow mb-3">
              <Heart className="w-7 h-7 fill-white" />
            </div>
            <h2 className="text-[22px] font-extrabold tracking-tight leading-tight">Vendet e tua të zemrës</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Bizneset që ke ruajtur për t'i rezervuar shpejt.</p>
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-[oklch(0.97_0.04_25)] text-[oklch(0.55_0.22_25)] flex items-center justify-center mb-4">
                <Heart className="w-9 h-9" />
              </div>
              <p className="font-extrabold text-base mb-1">Asnjë biznes i ruajtur</p>
              <p className="text-xs text-muted-foreground mb-5">Shtyp ❤ në një biznes për ta ruajtur këtu.</p>
              <Link to="/search" className="inline-flex items-center gap-1.5 bg-gradient-primary text-primary-foreground text-sm font-bold px-5 py-3 rounded-full shadow-glow press-scale">
                <Sparkles className="w-4 h-4" /> Eksploro biznese
              </Link>
            </div>
          ) : (
            items.map(({ favId, biz }) => (
              <div key={favId} className="relative animate-fade-in">
                <BusinessCard b={biz} variant="wide" />
                <button
                  onClick={() => remove(favId)}
                  className="absolute top-3 right-3 z-10 w-9 h-9 glass hairline rounded-full flex items-center justify-center shadow-soft press-scale"
                  aria-label="Hiq"
                >
                  <Trash2 className="w-4 h-4 text-destructive" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </MobileShell>
  );
}