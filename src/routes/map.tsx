import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, MapPin as PinIcon } from "lucide-react";
import { MobileShell } from "@/components/upio/MobileShell";
import { MapView, type MapPin } from "@/components/upio/MapView";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/map")({
  head: () => ({ meta: [{ title: "Hartë — UPIO" }, { name: "description", content: "Shfletoni bizneset në hartë me pin-a interaktive." }] }),
  component: MapPage,
});

function MapPage() {
  const [pins, setPins] = useState<MapPin[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase
        .from("businesses")
        .select("id,name,category,city,rating,is_vip,cover_url,lat,lng")
        .in("status", ["approved", "active"])
        .not("lat", "is", null)
        .not("lng", "is", null)
        .limit(500);
      if (!mounted) return;
      setPins(((data ?? []) as any[]).filter((b) => typeof b.lat === "number" && typeof b.lng === "number") as MapPin[]);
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
          <h1 className="text-xl font-extrabold flex items-center gap-2"><PinIcon className="w-5 h-5 text-primary" /> Hartë</h1>
          <p className="text-xs text-muted-foreground">{loading ? "Duke ngarkuar..." : `${pins.length} biznese me lokacion`}</p>
        </div>
      </header>
      <div className="px-5 pb-6">
        <MapView pins={pins} height={520} />
        {!loading && pins.length === 0 && (
          <p className="text-center text-sm text-muted-foreground mt-6">Asnjë biznes me koordinata ende.</p>
        )}
      </div>
    </MobileShell>
  );
}