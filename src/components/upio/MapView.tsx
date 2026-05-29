import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";

// Dynamically load Leaflet on the client to avoid SSR errors
const DEFAULT_ICON_URLS = {
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
};

export type MapPin = {
  id: string;
  name: string;
  category?: string;
  city?: string;
  rating?: number;
  is_vip?: boolean;
  cover_url?: string | null;
  lat: number;
  lng: number;
};

function FitBounds({ pins }: { pins: MapPin[] }) {
  const map = useMap();
  useEffect(() => {
    if (!pins.length) return;
    const bounds = pins.map((p) => [p.lat, p.lng] as [number, number]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
  }, [pins, map]);
  return null;
}

export function MapView({ pins, height = 360 }: { pins: MapPin[]; height?: number | string }) {
  const center = useMemo<[number, number]>(() => {
    if (pins.length) return [pins[0].lat, pins[0].lng];
    return [41.3275, 19.8187]; // Tirana fallback
  }, [pins]);
  const ref = useRef<any | null>(null);
  const [icons, setIcons] = useState<{ DefaultIcon?: any; VipIcon?: any } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let mounted = true;
    // Dynamically import leaflet to avoid SSR-time errors
    import("leaflet").then((L) => {
      if (!mounted) return;
      const DefaultIcon = L.icon({
        iconUrl: DEFAULT_ICON_URLS.iconUrl,
        iconRetinaUrl: DEFAULT_ICON_URLS.iconRetinaUrl,
        shadowUrl: DEFAULT_ICON_URLS.shadowUrl,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
      });
      L.Marker.prototype.options.icon = DefaultIcon;
      const VipIcon = L.divIcon({
        className: "",
        html: `<div style="background:linear-gradient(135deg,#f59e0b,#ef4444);width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 4px 10px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center"><span style="transform:rotate(45deg);color:white;font-weight:800;font-size:12px">★</span></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -28],
      });
      setIcons({ DefaultIcon, VipIcon });
    });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="rounded-2xl overflow-hidden border border-border shadow-soft" style={{ height }}>
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
        ref={(m) => { if (m) ref.current = m; }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pins.map((p) => {
          const iconProp = icons ? (p.is_vip ? icons.VipIcon : icons.DefaultIcon) : undefined;
          return (
            <Marker key={p.id} position={[p.lat, p.lng]} {...(iconProp ? { icon: iconProp } : {})}>
              <Popup>
                <div style={{ minWidth: 180 }}>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>{p.name}</div>
                  {p.category && <div style={{ fontSize: 11, color: "#666" }}>{p.category}{p.city ? ` · ${p.city}` : ""}</div>}
                  {typeof p.rating === "number" && (
                    <div style={{ fontSize: 12, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
                      <Star size={12} fill="#f59e0b" stroke="#f59e0b" /> {p.rating.toFixed(1)}
                    </div>
                  )}
                  <Link to="/business/$id" params={{ id: p.id }} style={{ display: "inline-block", marginTop: 6, color: "#2563eb", fontWeight: 700, fontSize: 12 }}>
                    Hap biznesin →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
        <FitBounds pins={pins} />
      </MapContainer>
    </div>
  );
}