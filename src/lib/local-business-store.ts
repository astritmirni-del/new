import { ensureBusinessImageFallback } from "@/lib/business-avatar";

const LOCAL_BUSINESSES_KEY = "upio_local_businesses";

export type LocalBusinessRecord = {
  id: string;
  name: string;
  category: string;
  city: string;
  status?: string;
  is_vip?: boolean;
  owner_id?: string;
  created_at?: string;
  rating?: number;
  reviews_count?: number;
  license_expires_at?: string | null;
  verified_tier?: string | null;
  verified?: boolean;
  badges?: string[];
  cover_url?: string | null;
  address?: string | null;
  description?: string | null;
  createdInApp?: boolean;
  [key: string]: unknown;
};

function normalizeBusiness(row: Record<string, unknown>): LocalBusinessRecord {
  const rawCover = (row.cover_url as string | null) ?? (row.coverImage as string | null) ?? (row.backgroundImage as string | null) ?? (row.image as string | null) ?? null;
  const rawProfile = (row.profileImage as string | null) ?? (row.avatar as string | null) ?? (row.logo_url as string | null) ?? null;
  const galleryUrls = Array.isArray(row.gallery_urls)
    ? (row.gallery_urls as string[])
    : Array.isArray(row.gallery)
      ? (row.gallery as string[])
      : Array.isArray(row.images)
        ? (row.images as string[])
        : Array.isArray(row.photos)
          ? (row.photos as string[])
          : [];

  const base = {
    ...row,
    id: String(row.id ?? ""),
    name: String(row.name ?? "Untitled Business"),
    category: String(row.category ?? row.categorySlug ?? "General"),
    city: String(row.city ?? row.location ?? "Tirana"),
    status: String(row.status ?? "approved"),
    is_vip: Boolean(row.is_vip ?? row.vip),
    owner_id: String(row.owner_id ?? "local-owner"),
    created_at: String(row.created_at ?? new Date().toISOString()),
    rating: Number(row.rating ?? 0),
    reviews_count: Number(row.reviews_count ?? row.reviews ?? 0),
    license_expires_at: row.license_expires_at ?? null,
    verified_tier: (row.verified_tier as string | null) ?? (row.verifiedBadge as string | null) ?? null,
    verified: Boolean(row.verified ?? Boolean((row.verified_tier as string | null) || (row.verifiedBadge as string | null))),
    badges: Array.isArray(row.badges) ? (row.badges as string[]) : [],
    address: (row.address as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    services: Array.isArray(row.services) ? (row.services as unknown[]) : [],
    createdInApp: true,
  };

  const enriched = ensureBusinessImageFallback({
    ...base,
    cover_url: rawCover ?? (base.cover_url as string | null) ?? null,
    coverImage: (base.coverImage as string | null) ?? rawCover ?? null,
    backgroundImage: (base.backgroundImage as string | null) ?? rawCover ?? null,
    profileImage: (base.profileImage as string | null) ?? rawProfile ?? null,
    avatar: (base.avatar as string | null) ?? (base.avatar_url as string | null) ?? rawProfile ?? null,
    gallery: galleryUrls.length ? galleryUrls : (Array.isArray(base.gallery) ? (base.gallery as string[]) : (Array.isArray(base.gallery_urls) ? (base.gallery_urls as string[]) : [])),
    images: galleryUrls.length ? galleryUrls : (Array.isArray(base.images) ? (base.images as string[]) : (Array.isArray(base.gallery_urls) ? (base.gallery_urls as string[]) : [])),
    photos: galleryUrls.length ? galleryUrls : (Array.isArray(base.photos) ? (base.photos as string[]) : (Array.isArray(base.gallery_urls) ? (base.gallery_urls as string[]) : [])),
    gallery_urls: galleryUrls.length ? galleryUrls : (Array.isArray(base.gallery_urls) ? (base.gallery_urls as string[]) : []),
    avatar_url: (base.avatar_url as string | null) ?? (base.avatar as string | null) ?? rawCover,
  });

  return {
    ...enriched,
    cover_url: enriched.cover_url ?? null,
    coverImage: enriched.coverImage ?? enriched.cover_url ?? null,
    backgroundImage: enriched.backgroundImage ?? enriched.cover_url ?? null,
    profileImage: enriched.profileImage ?? enriched.cover_url ?? null,
    avatar: enriched.avatar ?? enriched.avatar_url ?? enriched.cover_url ?? null,
    logo_url: enriched.logo_url ?? enriched.profileImage ?? enriched.avatar ?? null,
    gallery: enriched.gallery ?? [],
    images: enriched.images ?? [],
    photos: enriched.photos ?? [],
    gallery_urls: enriched.gallery_urls ?? [],
    avatar_url: enriched.avatar_url ?? enriched.avatar ?? enriched.profileImage ?? null,
  };
}

export function getLocalBusinesses(): LocalBusinessRecord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(LOCAL_BUSINESSES_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as unknown[];
    return (parsed || []).map((item) => normalizeBusiness(item as Record<string, unknown>));
  } catch {
    return [];
  }
}

export function saveLocalBusinesses(businesses: LocalBusinessRecord[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_BUSINESSES_KEY, JSON.stringify(businesses.map((item) => normalizeBusiness(item))));
}

export function upsertLocalBusiness(business: LocalBusinessRecord) {
  const current = getLocalBusinesses();
  const next = [
    ...current.filter((item) => item.id !== business.id),
    normalizeBusiness({ ...business, createdInApp: true }),
  ];
  saveLocalBusinesses(next);
  return next;
}

export function deleteLocalBusiness(id: string) {
  const current = getLocalBusinesses();
  const next = current.filter((item) => item.id !== id);
  saveLocalBusinesses(next);
  return next;
}
