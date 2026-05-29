import { Link } from "@tanstack/react-router";
import { Star, Crown, Heart, Clock, Zap, ShieldCheck } from "lucide-react";
import VerifiedBadge from "./VerifiedBadge";
import { OptimizedImage } from "./OptimizedImage";
import { resolveVerification, VerifiedUsername } from "./VerifiedUsername";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { coverFor, type DbBusiness } from "@/hooks/useBusinesses";
import { getCoverImageClassName } from "@/lib/profile-hero";

// Module-level caches so the same business across multiple home sections
// does not trigger duplicate network calls on every render/mount.
const promoCache = new Map<string, number>();
const promoInflight = new Map<string, Promise<number>>();
const favCache = new Map<string, string | null>(); // key: `${userId}:${bizId}`
const favInflight = new Map<string, Promise<string | null>>();

async function fetchPromo(bizId: string): Promise<number> {
  if (promoCache.has(bizId)) return promoCache.get(bizId)!;
  if (promoInflight.has(bizId)) return promoInflight.get(bizId)!;
  const p = (async () => {
    const { data } = await supabase
      .from("promotions")
      .select("discount_percent")
      .eq("business_id", bizId)
      .eq("is_active", true)
      .gt("ends_at", new Date().toISOString())
      .order("discount_percent", { ascending: false })
      .limit(1)
      .maybeSingle();
    const v = (data as any)?.discount_percent || 0;
    promoCache.set(bizId, v);
    promoInflight.delete(bizId);
    return v;
  })();
  promoInflight.set(bizId, p);
  return p;
}

async function fetchFav(userId: string, bizId: string): Promise<string | null> {
  const key = `${userId}:${bizId}`;
  if (favCache.has(key)) return favCache.get(key)!;
  if (favInflight.has(key)) return favInflight.get(key)!;
  const p = (async () => {
    const { data } = await supabase
      .from("user_favorites")
      .select("id")
      .eq("user_id", userId)
      .eq("business_id", bizId)
      .maybeSingle();
    const v = (data as any)?.id ?? null;
    favCache.set(key, v);
    favInflight.delete(key);
    return v;
  })();
  favInflight.set(key, p);
  return p;
}

export function BusinessCard({ b, variant = "default" }: { b: DbBusiness; variant?: "default" | "wide" }) {
  const img = coverFor(b);
  const { user } = useAuth();
  const [favId, setFavId] = useState<string | null>(() =>
    user ? favCache.get(`${user.id}:${b.id}`) ?? null : null,
  );
  const [promo, setPromo] = useState<number>(() => promoCache.get(b.id) ?? 0);

  useEffect(() => {
    if (!user) { setFavId(null); return; }
    let cancel = false;
    void fetchFav(user.id, b.id).then((v) => { if (!cancel) setFavId(v); });
    return () => { cancel = true; };
  }, [user, b.id]);

  useEffect(() => {
    let cancel = false;
    void fetchPromo(b.id).then((v) => { if (!cancel) setPromo(v); });
    return () => { cancel = true; };
  }, [b.id]);

  const toggleFav = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { toast.error("Hyr për të ruajtur"); return; }
    if (favId) {
      const { error } = await supabase.from("user_favorites").delete().eq("id", favId);
      if (error) return toast.error(error.message);
      setFavId(null);
      favCache.set(`${user.id}:${b.id}`, null);
    } else {
      const { data, error } = await supabase.from("user_favorites").insert({ user_id: user.id, business_id: b.id }).select("id").single();
      if (error) return toast.error(error.message);
      const newId = (data as any).id as string;
      setFavId(newId);
      favCache.set(`${user.id}:${b.id}`, newId);
      toast.success("U shtua te të preferuarat");
    }
  };

  // Heuristics for delivery-style chips (UPIO is bookings, but show context)
  const minSlot = 15; // shortest bookable slot
  const closed = b.is_on_holiday;
  const businessVerification = resolveVerification((b as any).verification, (b as any).verified_tier, (b as any).verified, (b as any).badges ?? null);
  const businessBadgeTier = businessVerification === "gold_verified" ? "gold" : businessVerification === "blue_verified" ? "blue" : "unverified";

  const HeartBtn = (
    <button onClick={toggleFav}
      className="absolute top-3 right-3 z-60 w-9 h-9 bg-card/95 backdrop-blur rounded-full flex items-center justify-center shadow-md press-scale"
      aria-label="Ruaj">
      <Heart className={`w-4 h-4 transition-all ${favId ? "fill-destructive text-destructive scale-110" : "text-foreground"}`} />
    </button>
  );

  const Badges = (
    <div className="absolute top-3 left-3 z-50 flex flex-col gap-1.5 items-start">
      {b.is_vip && (
        <span className="bg-gradient-vip text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-pop tracking-wide">
          <Crown className="w-3 h-3" /> VIP
        </span>
      )}
      {/* Verification badges: prefer explicit tier, then badges array, then boolean verified */}
      {businessBadgeTier === "gold" && (
        <div>
          <VerifiedBadge tier="gold" />
        </div>
      )}
      {businessBadgeTier === "blue" && (
        <div>
          <VerifiedBadge tier="blue" />
        </div>
      )}
      {promo > 0 && (
        <span className="bg-destructive text-destructive-foreground text-[10px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-pop tracking-wide">
          <span className="text-[10px] font-bold">% </span>-{promo}%
        </span>
      )}
      {b.instant_approval && !b.is_vip && (
        <span className="bg-card text-foreground text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-soft">
          <Zap className="w-3 h-3 text-primary" /> Instant
        </span>
      )}
    </div>
  );

  if (variant === "wide") {
    return (
      <Link to="/business/$id" params={{ id: b.id }} className="block group tap-highlight-none">
        <div className="rounded-3xl overflow-hidden bg-card shadow-card hover:shadow-float transition-all duration-300 press-scale">
            <div className="relative aspect-[16/10] overflow-hidden bg-muted transform-gpu">
            <OptimizedImage src={img} alt={b.name} className={`${getCoverImageClassName()} group-hover:scale-105 transition-transform duration-700 ease-out will-change-transform`} />
            {Badges}
            {HeartBtn}
            {closed && (
              <div className="absolute inset-0 bg-background/60 backdrop-blur-[1px] flex items-end p-4">
                <span className="bg-card text-foreground text-xs font-bold px-3 py-1.5 rounded-full shadow-md">Mbyllur përkohësisht</span>
              </div>
            )}
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <h3 className="font-extrabold text-base leading-tight flex-1 min-w-0 truncate">
                <VerifiedUsername name={b.name} verification={businessVerification} className="max-w-full" />
              </h3>
              <span className="flex items-center gap-1 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" />
                {Number(b.rating).toFixed(1)}
                <span className="text-muted-foreground font-medium">({b.reviews_count})</span>
              </span>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-1">{b.category} · {b.city}</p>
            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-foreground bg-muted px-2 py-1 rounded-full">
                <Clock className="w-3 h-3" /> nga {minSlot} min
              </span>
              {b.amenities && (b.amenities as any).home_service && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary-soft px-2 py-1 rounded-full">
                  Shërbim në shtëpi
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  }
  return (
    <Link to="/business/$id" params={{ id: b.id }} className="block group tap-highlight-none w-[240px] flex-shrink-0">
      <div className="rounded-3xl overflow-hidden bg-card shadow-card hover:shadow-elegant transition-all duration-300">
          <div className="relative aspect-[4/3] overflow-hidden bg-muted transform-gpu">
          <OptimizedImage src={img} alt={b.name} className={`${getCoverImageClassName()} group-hover:scale-105 transition-transform duration-700 ease-out will-change-transform`} />
          {Badges}
          {HeartBtn}
        </div>
        <div className="p-3">
          <h3 className="font-extrabold text-sm leading-tight min-w-0 truncate">
            <VerifiedUsername name={b.name} verification={businessVerification} className="max-w-full" />
          </h3>
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-3.5 h-3.5 fill-[oklch(0.78_0.16_80)] text-[oklch(0.78_0.16_80)]" />
            <span className="text-xs font-bold">{Number(b.rating).toFixed(1)}</span>
            <span className="text-[11px] text-muted-foreground">· {b.category}</span>
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-foreground bg-muted px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3" /> {minSlot} min
          </div>
        </div>
      </div>
    </Link>
  );
}
