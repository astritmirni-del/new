import { createFileRoute } from "@tanstack/react-router";
import { tryCreateServiceClient } from "@/lib/supabase-admin";
import { getDemoBusinessSeedData } from "@/lib/demo-business-seed";
import { getPublicBusinessFallback, isSupabaseAccessError } from "@/lib/public-business-fallback";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function createFallbackSeedResponse(reason: string) {
  return new Response(
    JSON.stringify({
      ok: true,
      seeded: true,
      fallback: true,
      businesses: getPublicBusinessFallback(),
      reason,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
}

export const Route = createFileRoute("/api/demo/seed")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const forceSeed = url.searchParams.get("force") === "1";

        try {
          const client = tryCreateServiceClient();
          if (!client) {
            throw new Error("Service role unavailable");
          }

          const { count, error: businessCountError } = await client
            .from("businesses")
            .select("id", { count: "exact", head: true });

          if (businessCountError) {
            throw businessCountError;
          }

          const { data: approvedRows, error: approvedError } = await client
            .from("businesses")
            .select("id")
            .in("status", ["approved", "active", "published"])
            .limit(100);

          if (approvedError) {
            throw approvedError;
          }

          if (!forceSeed && (count ?? 0) > 0 && (approvedRows?.length ?? 0) > 0) {
            return new Response(JSON.stringify({ ok: true, seeded: false, reason: "database already populated" }), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            });
          }

          const seedRows = getDemoBusinessSeedData().map((business) => ({
            ...business,
            slug: slugify(business.name),
            verified_tier: business.verified_tier ?? null,
            verified: Boolean(business.verified),
            badges: business.badges ?? [],
            verification: business.verification ?? (business.verified_tier ? (business.verified_tier === "gold" ? "gold_badge" : "blue_badge") : "no_badge"),
            reservation_enabled: Boolean(business.reservation_enabled),
            status: business.status ?? "approved",
            cover_url: business.cover_url,
            logo_url: business.logo_url,
            gallery_urls: business.gallery_urls ?? [],
            opening_hours: business.opening_hours ?? {},
            amenities: business.amenities ?? {},
            is_vip: Boolean(business.is_vip),
            rating: Number(business.rating ?? 0),
            reviews_count: Number(business.reviews_count ?? 0),
            created_at: business.created_at ?? new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }));

          const { error: upsertError } = await client.from("businesses").upsert(seedRows, { onConflict: "id" });
          if (upsertError) {
            throw upsertError;
          }

          const categoryRows = Array.from(new Set(seedRows.map((item) => item.category))).map((category, index) => ({
            slug: slugify(category),
            name_sq: category,
            name_en: category,
            icon: index % 2 === 0 ? "Sparkles" : "Store",
            color: index % 2 === 0 ? "#8b5cf6" : "#0ea5e9",
            sort_order: index + 1,
          }));

          await client.from("app_categories").upsert(categoryRows, { onConflict: "slug" });

          const serviceRows = seedRows.flatMap((business) =>
            (business as any).services.map((service: any, index: number) => ({
              id: `${business.id}-${index}`,
              business_id: business.id,
              name: service.name,
              description: service.description ?? `${service.name} for ${business.name}`,
              duration_minutes: Number(service.duration_minutes ?? 30),
              price: Number(service.price ?? 0),
              is_active: true,
              created_at: new Date().toISOString(),
            })),
          );

          if (serviceRows.length) {
            const { error: serviceError } = await client.from("services").upsert(serviceRows, { onConflict: "id" });
            if (serviceError) {
              throw serviceError;
            }
          }

          return new Response(JSON.stringify({ ok: true, seeded: true, businesses: seedRows.length, services: serviceRows.length }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (error) {
          console.warn("[demo.seed] Falling back to built-in demo businesses.", error);

          return createFallbackSeedResponse(
            isSupabaseAccessError(error)
              ? "Supabase access failed; using built-in demo businesses."
              : "Demo seed path failed; using built-in demo businesses instead."
          );
        }
      },
    },
  },
});
