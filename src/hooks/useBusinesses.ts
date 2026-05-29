import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { mergeLocalVerificationOverride } from "@/lib/verification";
import { getPublicBusinessFallback, isSupabaseAccessError } from "@/lib/public-business-fallback";
import { DEFAULT_BUSINESS_AVATAR, DEFAULT_BUSINESS_COVER, profileImageFor } from "@/lib/business-avatar";
import barber from "@/assets/biz-barber.jpg";
import salon from "@/assets/biz-salon.jpg";
import restaurant from "@/assets/biz-restaurant.jpg";
import dentist from "@/assets/biz-dentist.jpg";
import fitness from "@/assets/biz-fitness.jpg";
import hotel from "@/assets/biz-hotel.jpg";

const PUBLIC_BUSINESS_STATUSES = ["approved", "active", "published", "pending"] as const;

export type DbBusiness = {
  id: string;
  name: string;
  category: string;
  city: string;
  image?: string | null;
  coverImage?: string | null;
  backgroundImage?: string | null;
  profileImage?: string | null;
  avatar?: string | null;
  gallery?: string[] | null;
  images?: string[] | null;
  photos?: string[] | null;
  address: string | null;
  phone: string | null;
  description: string | null;
  cover_url: string | null;
  rating: number;
  reviews_count: number;
  is_vip: boolean;
  status: string;
  owner_id: string;
  lat: number | null;
  lng: number | null;
  opening_hours?: any;
  is_on_holiday?: boolean;
  instant_approval?: boolean;
  amenities?: any;
  badges?: string[];
  verification?: string | null;
  created_at?: string;
};

const FALLBACK_COVERS: Record<string, string> = {
  Berber: barber,
  Sallon: salon,
  Dentist: dentist,
  Restorant: restaurant,
  Hotel: hotel,
  Palestër: fitness,
};

export function coverFor(b: Pick<DbBusiness, "cover_url" | "coverImage" | "backgroundImage" | "profileImage" | "avatar" | "image" | "category">) {
  return b.cover_url || b.coverImage || b.backgroundImage || b.image || FALLBACK_COVERS[b.category] || DEFAULT_BUSINESS_COVER || DEFAULT_BUSINESS_AVATAR;
}

export function businessProfileImage(b: Pick<DbBusiness, "profileImage" | "avatar" | "logo_url" | "image" | "cover_url" | "coverImage" | "backgroundImage" | "category">) {
  return profileImageFor(b as any);
}

export function useApprovedBusinesses() {
  const [data, setData] = useState<DbBusiness[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancel = false;

    const loadApprovedBusinesses = async () => {
      try {
        // Always attempt to seed if database is empty first
        try {
          const seedResponse = await fetch("/api/demo/seed?force=1", { method: "POST" });
          if (seedResponse.ok) {
            const seedPayload = await seedResponse.json();
            if (seedPayload.seeded === true) {
              console.info("[useApprovedBusinesses] demo businesses seeded", seedPayload);
            }
          }
        } catch (seedError) {
          // Continue even if seed fails
          console.warn("[useApprovedBusinesses] demo seed request failed (may be normal)", seedError);
        }

        let data: any[] | null = null;
        let error: any = null;

        try {
          const publicResponse = await fetch("/api/public/businesses", { method: "GET" });
          if (publicResponse.ok) {
            const payload = await publicResponse.json();
            data = Array.isArray(payload?.businesses) ? payload.businesses : null;
          } else {
            console.warn("[useApprovedBusinesses] public businesses API unavailable, falling back to client query", await publicResponse.text());
          }
        } catch (publicError) {
          console.warn("[useApprovedBusinesses] public businesses API fetch failed, falling back to client query", publicError);
        }

        if (!data) {
          try {
            const result = await supabase
              .from("businesses")
              .select("*")
              .in("status", [...PUBLIC_BUSINESS_STATUSES])
              .order("created_at", { ascending: false });
            data = result.data;
            error = result.error;
          } catch (supabaseError) {
            error = supabaseError;
          }
        }

        if (cancel) return;

        if (error) {
          if (isSupabaseAccessError(error)) {
            data = getPublicBusinessFallback();
          } else {
            throw error;
          }
        }

        console.info("[useApprovedBusinesses] fetched businesses", { count: data?.length ?? 0, statusFilter: [...PUBLIC_BUSINESS_STATUSES] });

        if (!data?.length) {
          // If still no data after seed attempt, retry query
          const { data: retryData, error: retryError } = await supabase
            .from("businesses")
            .select("*")
            .in("status", [...PUBLIC_BUSINESS_STATUSES])
            .order("created_at", { ascending: false });

          if (cancel) return;
          if (retryError) throw retryError;

          const normalized = (retryData ?? [])
            .map((row: any) => mergeLocalVerificationOverride("business", row.id, row))
            .sort((a: any, b: any) => Number(b.is_vip ?? false) - Number(a.is_vip ?? false) || Number(b.rating ?? 0) - Number(a.rating ?? 0));

          console.info("[useApprovedBusinesses] retry refresh", { count: normalized.length, publicCount: normalized.filter((item: any) => PUBLIC_BUSINESS_STATUSES.includes(String(item.status ?? "").toLowerCase() as any)).length });
          setData(normalized as any);
          setLoading(false);
          return;
        }

        const normalized = (data ?? [])
          .map((row: any) => mergeLocalVerificationOverride("business", row.id, row))
          .sort((a: any, b: any) => Number(b.is_vip ?? false) - Number(a.is_vip ?? false) || Number(b.rating ?? 0) - Number(a.rating ?? 0));

        console.info("[useApprovedBusinesses] final render", { count: normalized.length, publicCount: normalized.filter((item: any) => PUBLIC_BUSINESS_STATUSES.includes(String(item.status ?? "").toLowerCase() as any)).length });
        setData(normalized as any);
      } catch (err) {
        console.error("[useApprovedBusinesses] unexpected error", err);
        if (!cancel) {
          setData([]);
        }
      } finally {
        if (!cancel) {
          setLoading(false);
        }
      }
    };

    void loadApprovedBusinesses();

    return () => { cancel = true; };
  }, []);

  return { businesses: data, loading };
}

export function useBusiness(id: string | undefined) {
  const [data, setData] = useState<DbBusiness | null>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancel = false;
    (async () => {
      const [{ data: b }, { data: svc }] = await Promise.all([
        supabase.from("businesses").select("*").eq("id", id).maybeSingle(),
        supabase.from("services").select("*").eq("business_id", id).eq("is_active", true).order("price"),
      ]);
      if (!cancel) {
        setData((b as any) || null);
        setServices(svc || []);
        setLoading(false);
      }
    })();
    return () => { cancel = true; };
  }, [id]);

  return { business: data, services, loading };
}
