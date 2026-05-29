import { Link } from "@tanstack/react-router";
import {
  MapPin, Search, ChevronDown, Sparkles,
  Scissors, UtensilsCrossed, Stethoscope, BedDouble, Dumbbell, Car, Smartphone,
  Pen, Camera, PawPrint, Heart, Building2, Plane, Scale, Sparkle, User,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BusinessCard } from "@/components/upio/BusinessCard";
import { PromotionsSection } from "@/components/upio/PromotionsSection";
import { Logo } from "@/components/upio/Logo";
import { HomeNotificationsEntry } from "@/components/upio/HomeNotificationsEntry";
import { OptimizedImage } from "@/components/upio/OptimizedImage";
import { categories } from "@/data/businesses";
import type { DbBusiness } from "@/hooks/useBusinesses";
import { coverFor } from "@/hooks/useBusinesses";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { preloadCriticalImages } from "@/lib/image-optimization";

const iconMap = {
  Scissors, UtensilsCrossed, Stethoscope, BedDouble, Dumbbell, Car, Smartphone,
  Pen, Camera, PawPrint, Heart, Building2, Plane, Scale, Sparkle, Sparkles,
} as const;

type Banner = { id: string; title: string; subtitle: string | null; image_url: string | null; link: string | null };
type RemoteCat = { slug: string; name_sq: string; name_en?: string; icon: string; color?: string; image_url?: string | null };

function SectionHeader({
  title, subtitle, search,
}: { title: string; subtitle?: string; search: { list: "newest" | "rated" | "popular" } }) {
  return (
    <div className="flex items-end justify-between px-5 mb-3">
      <div className="min-w-0 pr-3">
        <h2 className="text-[17px] font-extrabold tracking-tight">{title}</h2>
        {subtitle && <p className="text-[12px] text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <Link
        to="/browse"
        search={search}
        className="shrink-0 text-[11px] font-extrabold text-primary-foreground bg-primary px-3.5 py-2 rounded-full press-scale shadow-glow"
      >
        Të gjitha
      </Link>
    </div>
  );
}

function firstName(full: string | null | undefined): string {
  const p = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  return p[0] ?? "";
}

export function HomeExperience({
  businesses,
  city,
  onCityChange,
  locating,
  banners,
  onBannerClick,
  displayCategories,
}: {
  businesses: DbBusiness[];
  city: string;
  onCityChange: (c: string) => void;
  locating: boolean;
  banners: Banner[];
  onBannerClick: (b: Banner) => void;
  displayCategories: RemoteCat[] | typeof categories;
}) {
  const { user } = useAuth();
  const [bannerIdx, setBannerIdx] = useState(0);
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    if (!user) {
      setDisplayName("");
      return;
    }
    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();
        const n = (data as { full_name?: string } | null)?.full_name;
        setDisplayName(firstName(n) || user.email?.split("@")[0] || "");
      } catch (err) {
        console.error("HomeExperience: failed to load profile name", err);
        setDisplayName(user.email?.split("@")[0] || "");
      }
    })();
  }, [user]);

  // Preload critical images for smooth rendering
  useEffect(() => {
    const imagesToPreload: (string | null)[] = [];

    // Preload banner images
    banners.forEach((b) => {
      if (b.image_url) imagesToPreload.push(b.image_url);
    });

    // Preload first few business cover images
    if (businesses.length > 0) {
      businesses.slice(0, 6).forEach((b) => {
        const cover = coverFor(b);
        if (cover) imagesToPreload.push(cover);
      });
    }

    if (imagesToPreload.length > 0) {
      preloadCriticalImages(imagesToPreload.filter(Boolean));
    }
  }, [banners, businesses]);

  const topRated = useMemo(
    () => [...businesses].sort((a, b) => Number(b.rating) - Number(a.rating) || b.reviews_count - a.reviews_count).slice(0, 8),
    [businesses],
  );
  const newcomers = useMemo(
    () => [...businesses].sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    }).slice(0, 8),
    [businesses],
  );
  const popular = useMemo(
    () => [...businesses].sort((a, b) => b.reviews_count - a.reviews_count || Number(b.rating) - Number(a.rating)).slice(0, 8),
    [businesses],
  );

  const heroBanner = banners[bannerIdx] ?? banners[0];
  const heroImage = heroBanner?.image_url || (businesses[0] ? coverFor(businesses[0]) : null);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setBannerIdx((i) => (i + 1) % banners.length), 6000);
    return () => clearInterval(t);
  }, [banners.length]);

  const greetingLine = displayName
    ? `Përshëndetje, ${displayName}`
    : user
      ? "Përshëndetje"
      : "Përshëndetje";

  return (
    <div className="flex flex-col min-h-0">
      {/* Top bar (compact safe-top, no city text) */}
      <header className="bg-background/90 backdrop-blur-xl border-b border-border/40 app-safe-top-tight">
        <div className="px-5 pt-2 pb-2 flex items-center justify-between gap-3">
          <Logo size={32} showWordmark={false} />
          <div className="flex-1 flex items-center justify-center min-w-0 h-10 px-3">
            {/* Intentionally left blank to avoid duplicating city/location text */}
          </div>
          <div className="flex items-center gap-2">
            <HomeNotificationsEntry />
            <Link
              to={user ? "/profile" : "/auth"}
              search={user ? undefined : ({ mode: "login" } as never)}
              className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center press-scale shadow-glow shrink-0"
            >
              <User className="w-5 h-5 text-primary-foreground" />
            </Link>
          </div>
        </div>
      </header>

      {/* Greeting + search — clean, no time-of-day */}
      <section className="px-5 pt-5 pb-2">
        <p className="text-[13px] font-semibold text-muted-foreground">UPIO</p>
        <h1 className="text-[28px] font-black tracking-tight leading-tight mt-0.5">{greetingLine}</h1>
        <p className="text-sm text-muted-foreground mt-1">Çfarë do të rezervosh sot?</p>
      </section>

      <div className="px-5 mb-5">
        <Link
          to="/search"
          className="flex items-center gap-3 h-[52px] rounded-2xl bg-foreground text-background px-4 shadow-md press-scale"
        >
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Search className="w-5 h-5" />
          </div>
          <span className="text-[15px] font-bold flex-1">Kërko shërbime, biznese…</span>
        </Link>
      </div>

      {/* Promo hero */}
      {heroImage && (
        <div className="px-5 mb-6">
          <div className="relative overflow-hidden rounded-[24px] aspect-[2/1] shadow-card">
            <OptimizedImage src={heroImage} alt={heroBanner?.title || "Oferta"} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4 z-10">
              <p className="text-[10px] font-bold uppercase tracking-widest text-white/70 mb-1">Oferta</p>
              <h2 className="text-lg font-extrabold text-white leading-snug">
                {heroBanner?.title ?? "Zbulo biznese pranë teje"}
              </h2>
              {heroBanner?.subtitle && (
                <p className="text-xs text-white/75 mt-1 line-clamp-2">{heroBanner.subtitle}</p>
              )}
            </div>
            {heroBanner?.link && (
              <button type="button" className="absolute inset-0 z-20" onClick={() => onBannerClick(heroBanner)} aria-label={heroBanner.title} />
            )}
            {banners.length > 1 && (
              <div className="absolute bottom-3 right-4 z-30 flex gap-1">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => setBannerIdx(i)}
                    className={`h-1.5 rounded-full transition-all ${i === bannerIdx ? "w-4 bg-white" : "w-1.5 bg-white/40"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Categories */}
      <section className="mb-8">
        <div className="px-5 mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold">Kategoritë</h2>
          <Link to="/search" className="text-xs font-bold text-primary">Shiko të gjitha</Link>
        </div>
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-5 pb-1 snap-x">
          {(displayCategories as Array<{ slug: string; name?: string; name_sq?: string; icon: string; color?: string }>).slice(0, 14).map((c) => {
            const Icon = iconMap[c.icon as keyof typeof iconMap] ?? Sparkles;
            const label = "name_sq" in c && c.name_sq ? c.name_sq : c.name ?? c.slug;
            return (
              <Link
                key={c.slug}
                to="/search"
                search={{ category: c.slug }}
                className="snap-start shrink-0 w-[76px] press-scale"
              >
                <div className="w-[76px] h-[76px] rounded-[20px] bg-card border border-border/60 shadow-xs flex items-center justify-center mb-2">
                  <Icon className="w-7 h-7 text-primary" strokeWidth={2} />
                </div>
                <span className="text-[11px] font-bold text-center block leading-tight line-clamp-2">{label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {newcomers.length > 0 && (
        <section className="mb-8">
          <SectionHeader title="Më të rejat" subtitle="Shtuar së fundmi" search={{ list: "newest" }} />
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1 snap-x snap-mandatory">
            {newcomers.map((b) => <BusinessCard key={b.id} b={b} />)}
          </div>
        </section>
      )}

      {topRated.length > 0 && (
        <section className="mb-8">
          <SectionHeader title="Më të vlerësuarat" subtitle="Më të mirë vlerësuarat" search={{ list: "rated" }} />
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1 snap-x snap-mandatory">
            {topRated.map((b) => <BusinessCard key={b.id} b={b} />)}
          </div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="mb-8">
          <SectionHeader title="Popullor tani" subtitle="Më shumë rezervime" search={{ list: "popular" }} />
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1 snap-x snap-mandatory">
            {popular.map((b) => <BusinessCard key={b.id} b={b} />)}
          </div>
        </section>
      )}

      <PromotionsSection />
    </div>
  );
}
