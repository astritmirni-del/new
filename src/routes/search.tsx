import { createFileRoute } from "@tanstack/react-router";
import {
  Search as SearchIcon,
  X,
  TrendingUp,
  SlidersHorizontal,
  Crown,
  MapPin,
  Star,
  Clock,
  ArrowUpDown,
  Sparkles,
  Navigation,
  ShieldCheck,
  Wifi,
  ParkingCircle,
  Tag,
  Zap,
  Users,
  Calendar,
  Truck,
  Home,
  AlertCircle,
  BadgeCheck,
  Package,
  Wrench,
  Building2,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MobileShell } from "@/components/upio/MobileShell";
import { NotificationsBell } from "@/components/upio/NotificationsBell";
import { BusinessCard } from "@/components/upio/BusinessCard";
import { categories } from "@/data/businesses";
import { DbBusiness, useApprovedBusinesses } from "@/hooks/useBusinesses";
import { NORTH_MACEDONIA_CITIES } from "@/lib/macedonia";
import { suggestQueries } from "@/lib/search-autocorrect";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>): { category?: string; q?: string } => ({
    category: (s.category as string) || undefined,
    q: (s.q as string) || undefined,
  }),
  head: () => ({
    meta: [
      { title: "Kërko — UPIO" },
      {
        name: "description",
        content: "Gjej berberë, sallone, restorante dhe shumë më tepër pranë teje.",
      },
    ],
  }),
  component: SearchPage,
});

const trending = ["Berber", "Dentist", "Restorant", "Hotel", "Spa"];

type SortKey = "relevance" | "rating" | "popular" | "name";

type FilterFlags = {
  nearMe: boolean;
  topRated: boolean;
  availableToday: boolean;
  instantApproval: boolean;
  parking: boolean;
  wifi: boolean;
  visiblePrices: boolean;
  vipTrusted: boolean;
  verified: boolean;
  womenOnly: boolean;
  menOnly: boolean;
  familyFriendly: boolean;
  homeService: boolean;
  delivery: boolean;
  emergency: boolean;
  sameDay: boolean;
  weekend: boolean;
};

type SearchBusiness = DbBusiness & {
  subcategory?: string | null;
  show_service_prices?: boolean;
  verified?: boolean;
  amenities?: Record<string, boolean> | null;
  badges?: string[] | null;
  instant_approval?: boolean;
  opening_hours?: Record<string, { open: string; close: string; closed?: boolean }> | null;
};

const initialFlags: FilterFlags = {
  nearMe: false,
  topRated: false,
  availableToday: false,
  instantApproval: false,
  parking: false,
  wifi: false,
  visiblePrices: false,
  vipTrusted: false,
  verified: false,
  womenOnly: false,
  menOnly: false,
  familyFriendly: false,
  homeService: false,
  delivery: false,
  emergency: false,
  sameDay: false,
  weekend: false,
};

function SearchPage() {
  const { category, q: initialQ } = Route.useSearch();
  const { businesses, loading } = useApprovedBusinesses() as {
    businesses: SearchBusiness[];
    loading: boolean;
  };
  const [q, setQ] = useState<string>(initialQ ?? "");
  const [activeCat, setActiveCat] = useState(category);
  const [showFilters, setShowFilters] = useState(false);
  const [city, setCity] = useState<string>("");
  const [cityQuery, setCityQuery] = useState("");
  const [vipOnly, setVipOnly] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<SortKey>("relevance");
  const [flags, setFlags] = useState<FilterFlags>(initialFlags);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const toggleFlag = (k: keyof FilterFlags) => setFlags((p) => ({ ...p, [k]: !p[k] }));

  const cities = useMemo(() => {
    // Show canonical North Macedonia cities first, then any other unique cities present in data
    const dataCities = new Set<string>();
    businesses.forEach((b) => b.city && dataCities.add(b.city));
    const extras = Array.from(dataCities)
      .filter((c) => !NORTH_MACEDONIA_CITIES.includes(c))
      .sort();
    return [...NORTH_MACEDONIA_CITIES, ...extras];
  }, [businesses]);

  const filteredCities = useMemo(() => {
    if (!cityQuery) return cities;
    return cities.filter((c) => c.toLowerCase().includes(cityQuery.toLowerCase()));
  }, [cities, cityQuery]);

  const isOpenNow = (b: SearchBusiness): boolean => {
    const oh = b.opening_hours;
    if (!oh) return true;
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const now = new Date();
    const today = oh[days[now.getDay()]];
    if (!today || today.closed) return false;
    const cur = now.getHours() * 60 + now.getMinutes();
    const [oh1, om1] = String(today.open).split(":").map(Number);
    const [oh2, om2] = String(today.close).split(":").map(Number);
    return cur >= oh1 * 60 + om1 && cur <= oh2 * 60 + om2;
  };

  const results = useMemo(() => {
    const catName = categories.find((c) => c.slug === activeCat)?.name?.toLowerCase();
    const arr = businesses.filter((b) => {
      const catOk = !activeCat || b.category.toLowerCase() === catName;
      const text = (
        b.name +
        " " +
        b.category +
        " " +
        (b.description || "") +
        " " +
        b.city
      ).toLowerCase();
      const qOk = !q || text.includes(q.toLowerCase());
      const cityOk = !city || b.city === city;
      const vipOk = !vipOnly || b.is_vip;
      const minR = Math.max(minRating, flags.topRated ? 4.5 : 0);
      const ratingOk = b.rating >= minR;
      const openOk = !openNow || isOpenNow(b);
      const am = b.amenities ?? {};
      const parkOk = !flags.parking || am.parking;
      const wifiOk = !flags.wifi || am.wifi;
      const homeOk = !flags.homeService || am.home_service;
      const delivOk = !flags.delivery || am.delivery;
      const visPriceOk = !flags.visiblePrices || b.show_service_prices !== false;
      const verifiedOk = !flags.verified || b.verified === true;
      const vipTrustOk =
        !flags.vipTrusted || ((b.badges || []) as string[]).includes("vip_trusted");
      const instantOk = !flags.instantApproval || b.instant_approval === true;
      const sub = String(b.subcategory || "").toLowerCase();
      const womenOk = !flags.womenOnly || sub.includes("women") || sub.includes("femra");
      const menOk = !flags.menOnly || sub.includes("men") || sub.includes("burra");
      const familyOk = !flags.familyFriendly || sub.includes("family") || sub.includes("familje");
      const emergOk = !flags.emergency || sub.includes("emergency") || sub.includes("urgjenc");
      const sameDayOk = !flags.sameDay || isOpenNow(b);
      const availTodayOk = !flags.availableToday || isOpenNow(b);
      const oh = b.opening_hours;
      const weekendOk = !flags.weekend || (oh && (!oh.sat?.closed || !oh.sun?.closed));
      return (
        catOk &&
        qOk &&
        cityOk &&
        vipOk &&
        ratingOk &&
        openOk &&
        parkOk &&
        wifiOk &&
        homeOk &&
        delivOk &&
        visPriceOk &&
        verifiedOk &&
        vipTrustOk &&
        instantOk &&
        womenOk &&
        menOk &&
        familyOk &&
        emergOk &&
        sameDayOk &&
        availTodayOk &&
        weekendOk
      );
    });
    if (sort === "rating") arr.sort((a, b) => b.rating - a.rating);
    else if (sort === "popular") arr.sort((a, b) => b.reviews_count - a.reviews_count);
    else if (sort === "name") arr.sort((a, b) => a.name.localeCompare(b.name));
    return arr;
  }, [q, activeCat, businesses, city, vipOnly, minRating, openNow, sort, flags]);

  const flagsActive = Object.values(flags).filter(Boolean).length;
  const activeFilterCount =
    (city ? 1 : 0) +
    (vipOnly ? 1 : 0) +
    (openNow ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (sort !== "relevance" ? 1 : 0) +
    flagsActive;
  const hasActiveSearch = Boolean(q || activeCat || city || activeFilterCount > 0);

  const recommendedBusinesses = useMemo(() => {
    return businesses
      .filter((b) => b.rating >= 4.2)
      .sort((a, b) => {
        const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
        return ratingDiff || (b.reviews_count ?? 0) - (a.reviews_count ?? 0);
      })
      .slice(0, 8);
  }, [businesses]);

  const applyFiltersAndShowResults = () => {
    setShowFilters(false);
    requestAnimationFrame(() => {
      const el = document.getElementById("search-results");
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  // Fuzzy global suggestions (services + products + business autocorrect)
  type SuggestRow = {
    kind: string;
    id: string;
    title: string;
    subtitle: string | null;
    image_url: string | null;
    business_id: string;
    similarity: number;
  };
  const [smart, setSmart] = useState<SuggestRow[]>([]);
  useEffect(() => {
    // Sync `q` state with route search param so back/forward restores it
    setQ(initialQ ?? "");
  }, [initialQ]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setSmart([]);
      return;
    }
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc(
        "global_search" as never,
        { q: term, max_results: 18 } as never,
      );
      setSmart((data as unknown as SuggestRow[]) ?? []);
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  // Autocorrection suggestions
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setSuggestions([]);
      return;
    }
    const suggestions = suggestQueries(term);
    setSuggestions(suggestions.slice(0, 3)); // Limit to 3 suggestions
  }, [q]);

  const smartGrouped = useMemo(
    () => ({
      business: smart.filter((s) => s.kind === "business").slice(0, 6),
      service: smart.filter((s) => s.kind === "service").slice(0, 6),
      product: smart.filter((s) => s.kind === "product").slice(0, 8),
    }),
    [smart],
  );

  return (
    <MobileShell hideBell>
      <header className="px-5 pb-3 glass border-b border-border/40 app-safe-top-tight">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 bg-card hairline rounded-2xl px-3.5 h-12 shadow-xs focus-within:shadow-soft focus-within:border-primary/30 transition">
            <SearchIcon className="w-5 h-5 text-muted-foreground shrink-0" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Kërko çdo gjë…"
              className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted-foreground font-medium"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                className="w-5 h-5 rounded-full bg-muted flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={`relative h-12 w-12 rounded-2xl border flex items-center justify-center press-scale shadow-xs ${activeFilterCount > 0 || showFilters ? "bg-primary text-primary-foreground border-primary shadow-glow" : "bg-card border-border"}`}
            aria-label="Filtra"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-white text-[9px] font-extrabold flex items-center justify-center border-2 border-background">
                {activeFilterCount}
              </span>
            )}
          </button>
          <NotificationsBell variant="inline" />
        </div>

        <div className="flex gap-2 overflow-x-auto scrollbar-hide pt-3 -mx-5 px-5">
          <button
            onClick={() => setActiveCat("")}
            className={`shrink-0 text-xs font-extrabold px-3.5 h-9 rounded-full border transition-all press-scale ${!activeCat ? "bg-foreground text-background border-foreground shadow-pop" : "bg-card border-border text-foreground"}`}
          >
            Të gjitha
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              onClick={() => setActiveCat(c.slug)}
              className={`shrink-0 text-xs font-extrabold px-3.5 h-9 rounded-full border transition-all press-scale ${activeCat === c.slug ? "bg-foreground text-background border-foreground shadow-pop" : "bg-card border-border text-foreground"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </header>

      {/* Rezultatet — menjëherë pas header-it kur ka kërkim/filtra */}
      {hasActiveSearch && (
        <div id="search-results" className="px-5 pt-3 scroll-mt-24">
          {/* Autocorrection suggestions */}
          {suggestions.length > 0 && (
            <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200">
              <p className="text-xs text-amber-700 mb-2 font-medium">A nënkuptoit?</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <Link
                    key={suggestion}
                    to="/search"
                    search={{ q: suggestion }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white text-amber-700 text-xs font-semibold border border-amber-200 hover:bg-amber-100 transition"
                  >
                    <Sparkles className="w-3 h-3" />
                    {suggestion}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-muted-foreground font-medium">
              <b className="text-foreground font-extrabold">{results.length}</b>{" "}
              {results.length === 1 ? "rezultat" : "rezultate"}
              {city ? <span className="ml-1">· {city}</span> : null}
            </p>
            {sort !== "relevance" && (
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                {sort === "rating" ? "Sipas vlerësimit" : sort === "popular" ? "Popullor" : "A-Z"}
              </span>
            )}
          </div>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-44 rounded-3xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((b) => (
                <BusinessCard key={b.id} b={b} variant="wide" />
              ))}
              {smartGrouped.product.length > 0 && (
                <section className="pt-4">
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-3">
                    Produkte që përputhen
                  </h3>
                  <div className="grid grid-cols-1 gap-3">
                    {smartGrouped.product.map((p) => (
                      <Link
                        key={p.id}
                        to="/business/$id"
                        params={{ id: p.business_id }}
                        className="flex items-center gap-3 bg-card border border-border rounded-2xl p-3 hover:shadow-soft transition"
                      >
                        <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden flex items-center justify-center text-xs font-bold text-muted-foreground">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-sm truncate">{p.title}</p>
                          {p.subtitle && (
                            <p className="text-[12px] text-muted-foreground truncate">
                              {p.subtitle}
                            </p>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">Shiko</div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
              {results.length === 0 && (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-muted flex items-center justify-center mb-3">
                    <SearchIcon className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <p className="font-extrabold mb-1">Asnjë rezultat</p>
                  <p className="text-xs text-muted-foreground">
                    Provo një fjalë, kategori ose qytet tjetër.
                  </p>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={() => {
                        setCity("");
                        setVipOnly(false);
                        setOpenNow(false);
                        setMinRating(0);
                        setSort("relevance");
                        setFlags(initialFlags);
                      }}
                      className="mt-4 text-xs font-extrabold px-4 py-2 rounded-full bg-destructive/10 text-destructive"
                    >
                      Pastro filtrat
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!q && !activeCat && !city && activeFilterCount === 0 && (
        <div className="px-5 pt-5 space-y-5 animate-fade-in">
          <div>
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2.5">
              <TrendingUp className="w-3.5 h-3.5 text-primary" /> Në trend
            </h3>
            <div className="flex flex-wrap gap-2">
              {trending.map((t) => (
                <button
                  key={t}
                  onClick={() => setQ(t)}
                  className="text-sm font-bold px-3.5 h-9 rounded-full bg-card hairline shadow-xs press-scale"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" /> Filtra të shpejtë
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setVipOnly(true);
                  setShowFilters(false);
                }}
                className="flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-gradient-vip text-white text-xs font-extrabold press-scale shadow-soft"
              >
                <Crown className="w-3.5 h-3.5" /> Vetëm VIP
              </button>
              <button
                onClick={() => {
                  setOpenNow(true);
                  setShowFilters(false);
                }}
                className="flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-emerald-500 text-white text-xs font-extrabold press-scale shadow-soft"
              >
                <Clock className="w-3.5 h-3.5" /> Hapur tani
              </button>
              <button
                onClick={() => {
                  setMinRating(4.5);
                  setShowFilters(false);
                }}
                className="flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-amber-500 text-white text-xs font-extrabold press-scale shadow-soft"
              >
                <Star className="w-3.5 h-3.5 fill-current" /> Top 4.5+
              </button>
              <button
                onClick={() => {
                  setSort("popular");
                }}
                className="flex items-center justify-center gap-1.5 h-11 rounded-2xl bg-foreground text-background text-xs font-extrabold press-scale shadow-soft"
              >
                <ArrowUpDown className="w-3.5 h-3.5" /> Popullor
              </button>
            </div>
          </div>

          {recommendedBusinesses.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">Rekomandimet e ditës</h3>
                  <p className="text-xs text-muted-foreground">Bizneset më të vlerësuara dhe më të kërkuara.</p>
                </div>
                <button
                  onClick={() => setSort("rating")}
                  className="text-xs font-bold uppercase tracking-wide text-primary"
                >
                  Top Rated
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {recommendedBusinesses.map((b) => (
                  <BusinessCard key={b.id} b={b} variant="wide" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Smart suggestions */}
      {q.trim().length >= 2 &&
        (smartGrouped.service.length > 0 ||
          smartGrouped.product.length > 0 ||
          (results.length === 0 && smartGrouped.business.length > 0)) && (
          <div className="px-5 pt-4 space-y-4">
            {results.length === 0 && smartGrouped.business.length > 0 && (
              <SuggestSection
                icon={Building2}
                title="Mos ke menduar..."
                items={smartGrouped.business}
              />
            )}
            {smartGrouped.service.length > 0 && (
              <SuggestSection
                icon={Wrench}
                title="Shërbime që përputhen"
                items={smartGrouped.service}
              />
            )}
            {smartGrouped.product.length > 0 && (
              <SuggestSection
                icon={Package}
                title="Produkte që përputhen"
                items={smartGrouped.product}
              />
            )}
          </div>
        )}

      {/* Bottom-sheet filter drawer */}
      {showFilters && (
        <>
          <div
            onClick={() => setShowFilters(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[95] animate-fade-in"
          />
          <div
            className="fixed inset-0 m-auto w-full max-w-[480px] bg-card rounded-t-3xl z-[96] shadow-pop pop-in border border-border flex flex-col"
            style={{ maxHeight: "100svh" }}
          >
            <div className="bg-card/95 backdrop-blur-xl px-5 pt-3 pb-3 border-b border-border shrink-0">
              <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold tracking-tight">Filtra</h3>
                <button
                  onClick={() => setShowFilters(false)}
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center press-scale"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="px-5 py-4 space-y-5 overflow-y-auto flex-1">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Tag className="w-3 h-3" /> Kategoria
                </p>
                <div className="flex gap-1.5 flex-wrap">
                  <button
                    onClick={() => setActiveCat("")}
                    className={`text-xs font-extrabold px-3 h-8 rounded-full press-scale ${!activeCat ? "bg-foreground text-background" : "bg-secondary"}`}
                  >
                    Të gjitha
                  </button>
                  {categories.map((c) => (
                    <button
                      key={c.slug}
                      onClick={() => setActiveCat(activeCat === c.slug ? "" : c.slug)}
                      className={`text-xs font-extrabold px-3 h-8 rounded-full press-scale ${activeCat === c.slug ? "bg-foreground text-background" : "bg-secondary"}`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> Qyteti
                </p>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-border bg-background text-sm font-semibold"
                >
                  <option value="">Të gjitha qytetet</option>
                  {filteredCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Kërko në listë..."
                  className="w-full mt-2 px-3 py-2 rounded-lg border border-border bg-background text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setVipOnly((v) => !v)}
                  className={`text-xs font-extrabold h-12 rounded-2xl flex items-center justify-center gap-1.5 press-scale ${vipOnly ? "bg-gradient-vip text-white shadow-soft" : "bg-secondary"}`}
                >
                  <Crown className="w-3.5 h-3.5" /> Vetëm VIP
                </button>
                <button
                  onClick={() => setOpenNow((v) => !v)}
                  className={`text-xs font-extrabold h-12 rounded-2xl flex items-center justify-center gap-1.5 press-scale ${openNow ? "bg-emerald-500 text-white shadow-soft" : "bg-secondary"}`}
                >
                  <Clock className="w-3.5 h-3.5" /> Hapur tani
                </button>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Star className="w-3 h-3" /> Vlerësim min
                  </p>
                  <span className="text-sm font-extrabold text-primary">
                    {minRating.toFixed(1)} ⭐
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                  className="w-full accent-primary h-2"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground font-bold mt-1">
                  <span>0</span>
                  <span>2.5</span>
                  <span>5</span>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <ArrowUpDown className="w-3 h-3" /> Renditja
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["relevance", "rating", "popular", "name"] as SortKey[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSort(s)}
                      className={`text-xs font-extrabold h-11 rounded-xl press-scale ${sort === s ? "bg-primary text-primary-foreground shadow-glow" : "bg-secondary"}`}
                    >
                      {s === "relevance"
                        ? "Default"
                        : s === "rating"
                          ? "Vlerësim"
                          : s === "popular"
                            ? "Popullor"
                            : "A-Z"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" /> Karakteristika
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { k: "nearMe", icon: Navigation, label: "Pranë meje" },
                      { k: "topRated", icon: Star, label: "Top Rated" },
                      { k: "availableToday", icon: Calendar, label: "I lirë sot" },
                      { k: "instantApproval", icon: Zap, label: "Aprovim i menjëhershëm" },
                      { k: "sameDay", icon: Clock, label: "Same Day Booking" },
                      { k: "weekend", icon: Calendar, label: "Hap fundjavë" },
                      { k: "verified", icon: BadgeCheck, label: "Verifikuar" },
                      { k: "vipTrusted", icon: ShieldCheck, label: "VIP Trusted" },
                      { k: "visiblePrices", icon: Tag, label: "Çmime të dukshme" },
                      { k: "parking", icon: ParkingCircle, label: "Parking" },
                      { k: "wifi", icon: Wifi, label: "WiFi" },
                      { k: "homeService", icon: Home, label: "Shërbim në shtëpi" },
                      { k: "delivery", icon: Truck, label: "Delivery" },
                      { k: "emergency", icon: AlertCircle, label: "Urgjencë" },
                      { k: "womenOnly", icon: Users, label: "Vetëm femra" },
                      { k: "menOnly", icon: Users, label: "Vetëm burra" },
                      { k: "familyFriendly", icon: Users, label: "Familjar" },
                    ] as Array<{ k: keyof FilterFlags; icon: typeof Star; label: string }>
                  ).map(({ k, icon: Ic, label }) => (
                    <button
                      key={k}
                      onClick={() => toggleFlag(k)}
                      className={`text-[11px] font-extrabold h-11 rounded-xl press-scale flex items-center justify-center gap-1.5 px-2 ${flags[k] ? "bg-primary text-primary-foreground shadow-glow" : "bg-secondary"}`}
                    >
                      <Ic className="w-3.5 h-3.5 shrink-0" />{" "}
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="bg-card/95 backdrop-blur-xl border-t border-border px-5 py-3 flex gap-2 shrink-0">
              {activeFilterCount > 0 && (
                <button
                  onClick={() => {
                    setCity("");
                    setVipOnly(false);
                    setOpenNow(false);
                    setMinRating(0);
                    setSort("relevance");
                    setFlags(initialFlags);
                  }}
                  className="flex-1 text-xs font-extrabold h-11 rounded-2xl bg-destructive/10 text-destructive press-scale"
                >
                  Pastro
                </button>
              )}
              <button
                onClick={applyFiltersAndShowResults}
                className="flex-[2] text-xs font-extrabold h-11 rounded-2xl bg-primary text-primary-foreground shadow-glow press-scale"
              >
                Shfaq {results.length} {results.length === 1 ? "rezultat" : "rezultate"}
              </button>
            </div>
          </div>
        </>
      )}
    </MobileShell>
  );
}

function SuggestSection({
  icon: Icon,
  title,
  items,
}: {
  icon: typeof Star;
  title: string;
  items: Array<{
    id: string;
    title: string;
    subtitle: string | null;
    image_url: string | null;
    business_id: string;
  }>;
}) {
  return (
    <section>
      <h3 className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground mb-2">
        <Icon className="w-3.5 h-3.5 text-primary" /> {title}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {items.map((s) => (
          <Link
            key={s.id}
            to="/business/$id"
            params={{ id: s.business_id }}
            className="flex items-center gap-2.5 p-2 rounded-2xl bg-card border border-border hover:border-primary/40 transition press-scale"
          >
            {s.image_url ? (
              <img
                src={s.image_url}
                alt={s.title}
                className="w-12 h-12 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-muted shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold truncate">{s.title}</p>
              {s.subtitle && (
                <p className="text-[11px] text-muted-foreground truncate">{s.subtitle}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
