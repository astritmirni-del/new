import type { LucideIcon } from "lucide-react";
import { Wifi, Car, CreditCard, Truck, Home } from "lucide-react";

/** Keys stored in businesses.amenities jsonb — must match across editors and public profile */
export const AMENITY_DEFS = [
  { key: "wifi", label: "Wi-Fi falas", icon: Wifi },
  { key: "parking", label: "Parkim", icon: Car },
  { key: "card_payment", label: "Pagesë me kartë", icon: CreditCard },
  { key: "delivery", label: "Dorëzim", icon: Truck },
  { key: "home_service", label: "Shërbim në shtëpi", icon: Home },
] as const;

export type AmenityKey = (typeof AMENITY_DEFS)[number]["key"];

export function emptyAmenities(): Record<AmenityKey, boolean> {
  return Object.fromEntries(AMENITY_DEFS.map((a) => [a.key, false])) as Record<AmenityKey, boolean>;
}

export function normalizeAmenities(raw: Record<string, boolean> | null | undefined): Record<AmenityKey, boolean> {
  const base = emptyAmenities();
  if (!raw) return base;
  for (const { key } of AMENITY_DEFS) {
    if (raw[key]) base[key] = true;
  }
  // Legacy keys from old editor
  if (raw.online_booking && !base.card_payment) base.card_payment = true;
  return base;
}

export function activeAmenities(raw: Record<string, boolean> | null | undefined) {
  const n = normalizeAmenities(raw);
  return AMENITY_DEFS.filter((a) => n[a.key]);
}
