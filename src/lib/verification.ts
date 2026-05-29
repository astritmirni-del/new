import { tryCreateServiceClient } from "@/lib/supabase-admin";

export type VerificationTier = "unverified" | "blue" | "gold";
export type VerificationTarget = "business" | "user";

export function normalizeVerificationTier(value: unknown): VerificationTier {
  const raw = String(value ?? "").toLowerCase().trim();

  if (raw === "gold_badge" || raw === "gold" || raw.includes("gold_verified") || raw === "premium") return "gold";
  if (raw === "blue_badge" || raw === "blue" || raw.includes("verified_blue") || raw.includes("silver") || raw.includes("vip") || raw === "verified" || raw === "true" || raw === "1") return "blue";
  if (raw === "pending_verification" || raw === "pending" || raw === "no_badge" || raw === "none" || raw === "unverified" || raw === "false" || raw === "0" || raw === "") return "unverified";

  return "unverified";
}

const LOCAL_VERIFICATION_KEY = "upio_verification_overrides";
const LOCAL_MEMORY_KEY = "__upio_local_verification_store__";

type LocalVerificationStore = Record<VerificationTarget, Record<string, unknown>>;

function preserveMediaAliases<T extends Record<string, unknown>>(value: T) {
  const coverUrl = (value as { cover_url?: string | null; coverImage?: string | null; backgroundImage?: string | null; image?: string | null }).cover_url
    ?? (value as { coverImage?: string | null }).coverImage
    ?? (value as { backgroundImage?: string | null }).backgroundImage
    ?? (value as { image?: string | null }).image
    ?? null;

  const profileUrl = (value as { profileImage?: string | null; avatar?: string | null; avatar_url?: string | null; logo_url?: string | null }).profileImage
    ?? (value as { avatar?: string | null }).avatar
    ?? (value as { avatar_url?: string | null }).avatar_url
    ?? (value as { logo_url?: string | null }).logo_url
    ?? null;

  const gallery = Array.isArray((value as { gallery?: unknown[] }).gallery)
    ? (value as { gallery: string[] }).gallery
    : Array.isArray((value as { gallery_urls?: unknown[] }).gallery_urls)
      ? (value as { gallery_urls: string[] }).gallery_urls
      : Array.isArray((value as { images?: unknown[] }).images)
        ? (value as { images: string[] }).images
        : Array.isArray((value as { photos?: unknown[] }).photos)
          ? (value as { photos: string[] }).photos
          : [];

  return {
    cover_url: coverUrl,
    coverImage: (value as { coverImage?: string | null }).coverImage ?? coverUrl,
    backgroundImage: (value as { backgroundImage?: string | null }).backgroundImage ?? coverUrl,
    profileImage: (value as { profileImage?: string | null }).profileImage ?? profileUrl,
    avatar: (value as { avatar?: string | null }).avatar ?? (value as { avatar_url?: string | null }).avatar_url ?? profileUrl,
    logo_url: (value as { logo_url?: string | null }).logo_url ?? profileUrl,
    gallery,
    images: gallery,
    photos: gallery,
    avatar_url: (value as { avatar_url?: string | null }).avatar_url ?? (value as { avatar?: string | null }).avatar ?? profileUrl,
    image: (value as { image?: string | null }).image ?? coverUrl,
    gallery_urls: gallery,
  } as Partial<T>;
}

function readLocalOverrides(): LocalVerificationStore {
  if (typeof globalThis !== "undefined") {
    const stored = (globalThis as typeof globalThis & { [key: string]: unknown })[LOCAL_MEMORY_KEY];
    if (stored && typeof stored === "object") return stored as LocalVerificationStore;
  }

  if (typeof window === "undefined") return {} as LocalVerificationStore;

  try {
    return JSON.parse(window.localStorage.getItem(LOCAL_VERIFICATION_KEY) || "{}") as LocalVerificationStore;
  } catch {
    return {} as LocalVerificationStore;
  }
}

function writeLocalOverrides(overrides: LocalVerificationStore) {
  if (typeof globalThis !== "undefined") {
    (globalThis as typeof globalThis & { [key: string]: unknown })[LOCAL_MEMORY_KEY] = overrides;
  }
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOCAL_VERIFICATION_KEY, JSON.stringify(overrides));
  }
}

export function getLocalVerificationOverride(target: VerificationTarget, id: string) {
  const overrides = readLocalOverrides();
  return overrides?.[target]?.[String(id).trim()] ?? null;
}

export function mergeLocalVerificationOverride<T extends Record<string, unknown>>(target: VerificationTarget, id: string, value: T): T {
  const override = getLocalVerificationOverride(target, id);
  if (!override) return value;

  const normalizedTier = normalizeVerificationTier((override as { verified_tier?: unknown; verifiedBadge?: unknown }).verified_tier ?? (override as { verifiedBadge?: unknown }).verifiedBadge ?? null);

  return {
    ...value,
    ...preserveMediaAliases(value),
    ...override,
    verified_tier: normalizedTier === "unverified" ? null : normalizedTier,
    verified: normalizedTier !== "unverified",
    verifiedBadge: normalizedTier === "unverified" ? "no_badge" : normalizedTier === "gold" ? "gold_badge" : "blue_badge",
    badges: normalizedTier === "gold" ? ["verified_gold"] : normalizedTier === "blue" ? ["verified_blue"] : [],
    verification: normalizedTier === "gold" ? "gold_badge" : normalizedTier === "blue" ? "blue_badge" : "no_badge",
  } as T;
}

export function saveLocalVerificationOverride(target: VerificationTarget, id: string, tier: VerificationTier) {
  const overrides = readLocalOverrides();
  const normalizedTier = tier === "unverified" ? "unverified" : tier;
  const next: LocalVerificationStore = {
    ...overrides,
    [target]: {
      ...(overrides[target] ?? {}),
      [String(id).trim()]:
        target === "business"
          ? {
              verified_tier: normalizedTier,
              verified: normalizedTier !== "unverified",
              verifiedBadge: normalizedTier === "unverified" ? "no_badge" : normalizedTier === "gold" ? "gold_badge" : "blue_badge",
              badges: tierToBadges(normalizedTier),
              verification: normalizedTier === "gold" ? "gold_badge" : normalizedTier === "blue" ? "blue_badge" : "no_badge",
            }
          : {
              vip_tier: normalizedTier === "gold" ? "gold" : normalizedTier === "blue" ? "silver" : "none",
              verification_tier: normalizedTier,
              is_verified: normalizedTier !== "unverified",
            },
    },
  };
  writeLocalOverrides(next);
  return next[target]?.[String(id).trim()];
}

export function tierToBadges(tier: VerificationTier): string[] {
  if (tier === "gold") return ["verified_gold"];
  if (tier === "blue") return ["verified_blue"];
  return [];
}

/** Apply business verification — tries verified_tier, falls back to verified + badges */
export async function applyBusinessVerification(
  client: unknown,
  businessId: string,
  tier: VerificationTier,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const serviceClient = (client as { from?: unknown } | null)?.from ? (client as any) : tryCreateServiceClient();
  const normalizedTier = tier === "unverified" ? null : tier;
  const verificationLabel = normalizedTier === "gold" ? "gold_badge" : normalizedTier === "blue" ? "blue_badge" : "no_badge";
  const badges = normalizedTier === "gold" ? ["verified_gold"] : normalizedTier === "blue" ? ["verified_blue"] : [];

  if (serviceClient) {
    const { error } = await serviceClient
      .from("businesses")
      .update({ verified_tier: normalizedTier, verified: normalizedTier !== null, badges, verification: verificationLabel, updated_at: new Date().toISOString() })
      .eq("id", String(businessId).trim());

    if (error) return { ok: false, error: error.message };
  }

  saveLocalVerificationOverride("business", String(businessId).trim(), tier);
  return { ok: true };
}

export async function applyUserVerification(
  client: unknown,
  userId: string,
  tier: VerificationTier,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const serviceClient = (client as { from?: unknown } | null)?.from ? (client as any) : tryCreateServiceClient();
  const normalizedTier = tier === "unverified" ? null : tier;
  const verificationLabel = normalizedTier === "gold" ? "gold_badge" : normalizedTier === "blue" ? "blue_badge" : "no_badge";
  const badges = normalizedTier === "gold" ? ["verified_gold"] : normalizedTier === "blue" ? ["verified_blue"] : [];

  if (serviceClient) {
    const { error } = await serviceClient
      .from("profiles")
      .update({ verification_tier: normalizedTier, is_verified: normalizedTier !== null, badges, verification: verificationLabel, updated_at: new Date().toISOString() })
      .eq("id", String(userId).trim());

    if (error) return { ok: false, error: error.message };
  }

  saveLocalVerificationOverride("user", String(userId).trim(), tier);
  return { ok: true };
}

export function parseVerificationError(raw: string): string {
  try {
    const j = JSON.parse(raw) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* plain text */
  }
  if (raw.includes("Admin only")) return "Vetëm super admin mund të ndryshojë verifikimin (ose shto SERVICE_ROLE_KEY).";
  if (raw.includes("invalid input syntax for type uuid") || raw.includes("type uuid"))
    return "ID nuk është UUID i vlefshëm ose po përdoret ID gabim — kontrollo të dhënat e biznesit/profilit.";
  if (raw.includes("verified_tier")) return "Kolona verified_tier mungon — ekzekuto supabase db push.";
  if (raw.includes("SUPABASE_SERVICE_ROLE")) return raw;
  return raw || "Gabim i panjohur";
}
