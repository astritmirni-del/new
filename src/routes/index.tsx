import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { MobileShell } from "@/components/upio/MobileShell";
import { HomeExperience } from "@/components/upio/HomeExperience";
import { categories } from "@/data/businesses";
import { useApprovedBusinesses } from "@/hooks/useBusinesses";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { DEFAULT_MK_CITY, nearestMkCity, normalizeMkCity } from "@/lib/macedonia";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "UPIO — Rezervo shërbime në sekonda" },
      { name: "description", content: "Zbulo, rezervo dhe vlerëso berberët, sallonet, restorantet, hotelet dhe 100+ shërbime lokale." },
      { property: "og:title", content: "UPIO — Rezervo shërbime në sekonda" },
      { property: "og:description", content: "Rezervime të shpejta për gjithçka rreth teje." },
    ],
  }),
  component: Home,
});

function Home() {
  const { businesses, loading } = useApprovedBusinesses();
  const { user } = useAuth();
  const [city, setCity] = useState<string>(DEFAULT_MK_CITY);
  const [locating, setLocating] = useState(false);
  const [banners, setBanners] = useState<Array<{ id: string; title: string; subtitle: string | null; image_url: string | null; link: string | null }>>([]);
  const [remoteCategories, setRemoteCategories] = useState<typeof categories | null>(null);

  const trackBannerClick = (banner: { id: string; link: string | null; title: string }) => {
    if (!banner.link) return;
    try {
      localStorage.setItem(`upio_banner_clicked_${banner.id}`, new Date().toISOString());
    } catch {
      // ignore
    }
    const socialMatch = /instagram\.com|facebook\.com|tiktok\.com/i;
    if (socialMatch.test(banner.link)) {
      toast.success("Po! Je pjesëmarrës në lojën e ndjekjes sociale.");
    } else {
      toast.success("Je bërë pjesëmarrës në lojë!");
    }
    try {
      void supabase.from("banner_clicks").insert({ banner_id: banner.id, clicked_at: new Date().toISOString() });
    } catch {
      // ignore
    }
    window.open(banner.link, "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("upio_city");
      if (saved) setCity(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from("banners")
          .select("id,title,subtitle,image_url,link")
          .eq("is_active", true)
          .lte("starts_at", new Date().toISOString())
          .gt("ends_at", new Date().toISOString())
          .order("position", { ascending: true })
          .limit(5);
        setBanners((data ?? []) as typeof banners);
      } catch (err) {
        console.error("Home: failed to load banners", err);
      }

      try {
        const { data } = await supabase
          .from("app_categories")
          .select("slug,name_sq,name_en,icon,color,image_url")
          .order("sort_order", { ascending: true });
        if (data?.length) {
          const mapped = (data as any[]).map((d) => ({ slug: d.slug, name: d.name_sq ?? d.name_en ?? d.slug, icon: d.icon ?? "", color: d.color ?? "" }));
          setRemoteCategories(mapped as typeof categories);
        }
      } catch (err) {
        console.error("Home: failed to load app categories", err);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("city").eq("id", user.id).maybeSingle().then(({ data }) => {
      const d = data as { city?: string } | null;
      if (d?.city) setCity(normalizeMkCity(d.city));
    });
  }, [user]);

  const detectLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const found = nearestMkCity(pos.coords.latitude, pos.coords.longitude);
        setCity(found);
        try {
          localStorage.setItem("upio_city", found);
        } catch {
          // ignore
        }
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem("upio_city")) detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setCityPersist = (c: string) => {
    setCity(c);
    try {
      localStorage.setItem("upio_city", c);
    } catch {
      // ignore
    }
  };

  const displayCategories = remoteCategories && remoteCategories.length > 0 ? remoteCategories : categories;

  return (
    <MobileShell hideBell>
      {/* Debug panel removed */}
      {loading ? (
        <div className="px-5 pt-[var(--app-safe-top)] space-y-4">
          <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
          <div className="h-44 rounded-[28px] bg-muted/60 animate-pulse" />
          <div className="h-14 rounded-2xl bg-muted/60 animate-pulse" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 rounded-3xl bg-muted/60 animate-pulse" />
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <div className="px-5 py-12 text-center pt-[var(--app-safe-top)]">
          <p className="font-semibold mb-1">Ende nuk ka biznese të shfaqura</p>
          <p className="text-xs text-muted-foreground">Bizneset e reja shfaqen menjëherë te klientët; super admini mund t’i aprovosh më vonë nga paneli.</p>
        </div>
      ) : (
        <HomeExperience
          businesses={businesses}
          city={city}
          onCityChange={setCityPersist}
          locating={locating}
          banners={banners}
          onBannerClick={trackBannerClick}
          displayCategories={displayCategories}
        />
      )}
    </MobileShell>
  );
}
