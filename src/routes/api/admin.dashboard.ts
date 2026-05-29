import { createFileRoute } from "@tanstack/react-router";
import { requirePlatformStaff } from "@/lib/admin-api-auth";
import { withRateLimit } from "@/lib/api-guard";
import { createUserClient, tryCreateServiceClient } from "@/lib/supabase-admin";
import { mergeAdminBusinessData, resolveAdminBookingData } from "@/lib/admin-business-data";
import { canUseDatabaseBusinessId } from "@/lib/fetch-business";
import { getLocalBusinesses } from "@/lib/local-business-store";
import { businesses as sampleBusinesses } from "@/data/businesses";
import { getDemoBusinessSeedData } from "@/lib/demo-business-seed";

function parseRecoveryBusinesses(headerValue: string | null) {
  if (!headerValue) return [];

  try {
    const parsed = JSON.parse(headerValue);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("[admin.dashboard] Invalid x-local-businesses header", error);
    return [];
  }
}

async function recoverMissingBusinesses(
  client: ReturnType<typeof tryCreateServiceClient>,
  explicitBusinesses: any[] = [],
) {
  if (!client) return { inserted: 0, error: null as unknown };

  const sourceBusinesses = explicitBusinesses.length > 0 ? explicitBusinesses : getLocalBusinesses();
  if (!sourceBusinesses.length) {
    return { inserted: 0, error: null as unknown };
  }

  const { data: existing, error: countError } = await client.from("businesses").select("id, slug");
  if (countError) return { inserted: 0, error: countError };

  const existingIds = new Set((existing ?? []).map((row: any) => String(row.id)));
  const existingSlugs = new Set((existing ?? []).map((row: any) => String(row.slug || "")));

  const recoveryRows = sourceBusinesses
    .filter((business) => {
      const candidateId = String((business as any).id ?? "");
      return !existingIds.has(candidateId) && !existingSlugs.has((business as any).slug || "");
    })
    .map((business) => ({
      id: canUseDatabaseBusinessId(String((business as any).id ?? "")) ? String((business as any).id) : crypto.randomUUID(),
      owner_id: String((business as any).owner_id ?? "system-recovery"),
      name: String(business.name ?? "Untitled Business"),
      category: String(business.category ?? "General"),
      city: String((business as any).city ?? "Tirana"),
      address: (business as any).address ?? null,
      phone: (business as any).phone ?? null,
      description: (business as any).description ?? null,
      slug: String((business as any).slug ?? `${String(business.category ?? "general").toLowerCase().replace(/\s+/g, "-")}-${String(business.name ?? "business").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Math.random().toString(36).slice(2, 6)}`),
      status: String((business as any).status ?? "approved") as "approved" | "pending" | "rejected" | "suspended",
      is_vip: Boolean((business as any).is_vip ?? (business as any).vip ?? false),
      rating: Number((business as any).rating ?? 0),
      reviews_count: Number((business as any).reviews_count ?? (business as any).reviews ?? 0),
      cover_url: (business as any).cover_url ?? (business as any).coverImage ?? (business as any).image ?? null,
      logo_url: (business as any).logo_url ?? (business as any).profileImage ?? (business as any).image ?? null,
      gallery_urls: Array.isArray((business as any).gallery_urls) ? (business as any).gallery_urls : Array.isArray((business as any).gallery) ? (business as any).gallery : ((business as any).images ?? []).filter(Boolean),
      amenities: (business as any).amenities ?? {},
      opening_hours: (business as any).opening_hours ?? {},
      loyalty_enabled: Boolean((business as any).loyalty_enabled ?? false),
      loyalty_rate: Number((business as any).loyalty_rate ?? 0),
      cancellation_window_hours: Number((business as any).cancellation_window_hours ?? 24),
      instant_approval: Boolean((business as any).instant_approval ?? true),
      is_on_holiday: Boolean((business as any).is_on_holiday ?? false),
      verified: Boolean((business as any).verified ?? true),
      verified_tier: (business as any).verified_tier ?? "blue",
      trust_score: Number((business as any).trust_score ?? 0),
      badges: Array.isArray((business as any).badges) ? (business as any).badges : [],
      created_at: (business as any).created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

  if (!recoveryRows.length) return { inserted: 0, error: null };

  const { error } = await client.from("businesses").insert(recoveryRows);
  return { inserted: recoveryRows.length, error };
}

async function seedDemoBusinessesIfNeeded(client: ReturnType<typeof tryCreateServiceClient>) {
  if (!client) return { inserted: 0, error: null as unknown };

  const { count, error: countError } = await client
    .from("businesses")
    .select("id", { count: "exact", head: true });

  if (countError) return { inserted: 0, error: countError };
  if ((count ?? 0) > 0) return { inserted: 0, error: null };

  const seedRows = getDemoBusinessSeedData().map((business) => ({
    ...business,
    slug: String(business.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    status: business.status ?? "approved",
    reservation_enabled: Boolean(business.reservation_enabled),
    verified_tier: business.verified_tier ?? null,
    verified: Boolean(business.verified),
    badges: business.badges ?? [],
    verification: business.verification ?? (business.verified_tier ? (business.verified_tier === "gold" ? "gold_badge" : "blue_badge") : "no_badge"),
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

  const { error } = await client.from("businesses").insert(seedRows);
  if (error) return { inserted: 0, error };

  const serviceRows = seedRows.flatMap((business: any) =>
    (business.services ?? []).map((service: any, index: number) => ({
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
    if (serviceError) return { inserted: seedRows.length, error: serviceError };
  }

  return { inserted: seedRows.length, error: null };
}

export const Route = createFileRoute("/api/admin/dashboard")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const limited = withRateLimit(request);
        if (limited) return limited;
        try {
          const guard = await requirePlatformStaff(request);
          if (!guard.ok) return guard.res;

          const auth = request.headers.get("authorization") || request.headers.get("Authorization");
          const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
          const recoveryBusinesses = parseRecoveryBusinesses(request.headers.get("x-local-businesses"));
          const forceRecovery = request.headers.get("x-force-recovery") === "1";
          const adminClient = tryCreateServiceClient();
          const userClient = token ? createUserClient(token) : null;
          const client = adminClient ?? userClient;
          const usingServiceKey = Boolean(adminClient);

          if (!client) {
            return new Response(
              JSON.stringify({ error: "Unauthorized or missing Supabase auth token" }),
              { status: 401, headers: { "Content-Type": "application/json" } },
            );
          }

          if (!usingServiceKey) {
            console.warn(
              "SUPABASE_SERVICE_ROLE_KEY missing; using authenticated user fallback for admin dashboard.",
            );
          }

          const [
            bizSettled,
            bkSettled,
            rvSettled,
            prSettled,
            couSettled,
            tkSettled,
            vipSettled,
            auSettled,
            bnSettled,
            catSettled,
            stgSettled,
            tplSettled,
          ] = await Promise.allSettled([
            client
              .from("businesses")
              .select(
                "id,name,category,city,status,is_vip,owner_id,created_at,rating,reviews_count,license_expires_at,verified_tier,verified,badges",
              )
              .order("created_at", { ascending: false }),
            client
              .from("bookings")
              .select("id,booking_date,booking_time,status,business_id,user_id,total_price")
              .order("booking_date", { ascending: false })
              .limit(5000),
            client
              .from("reviews")
              .select("id,business_id,user_id,rating,comment,created_at")
              .order("created_at", { ascending: false })
              .limit(200),
            client.from("promotions").select("*").order("created_at", { ascending: false }),
            client.from("coupons").select("*").order("created_at", { ascending: false }),
            client
              .from("support_tickets")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(200),
            usingServiceKey
              ? client.rpc("suggest_vip_users")
              : Promise.resolve({ data: [], error: null }),
            client
              .from("business_audit_log")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(100),
            client.from("banners").select("*").order("position", { ascending: true }),
            client.from("app_categories").select("*").order("sort_order", { ascending: true }),
            client
              .from("platform_settings")
              .select("key,value,description")
              .order("key", { ascending: true }),
            client.from("notification_templates").select("*").order("slug", { ascending: true }),
          ]);

          const bizRes =
            bizSettled.status === "fulfilled"
              ? bizSettled.value
              : { data: [], error: bizSettled.reason };
          const bkRes =
            bkSettled.status === "fulfilled"
              ? bkSettled.value
              : { data: [], error: bkSettled.reason };
          const rvRes =
            rvSettled.status === "fulfilled"
              ? rvSettled.value
              : { data: [], error: rvSettled.reason };
          const prRes =
            prSettled.status === "fulfilled"
              ? prSettled.value
              : { data: [], error: prSettled.reason };
          const couRes =
            couSettled.status === "fulfilled"
              ? couSettled.value
              : { data: [], error: couSettled.reason };
          const tkRes =
            tkSettled.status === "fulfilled"
              ? tkSettled.value
              : { data: [], error: tkSettled.reason };
          const vipRes =
            vipSettled.status === "fulfilled"
              ? vipSettled.value
              : { data: [], error: vipSettled.reason };
          const auRes =
            auSettled.status === "fulfilled"
              ? auSettled.value
              : { data: [], error: auSettled.reason };
          const bnRes =
            bnSettled.status === "fulfilled"
              ? bnSettled.value
              : { data: [], error: bnSettled.reason };
          const catRes =
            catSettled.status === "fulfilled"
              ? catSettled.value
              : { data: [], error: catSettled.reason };
          const stgRes =
            stgSettled.status === "fulfilled"
              ? stgSettled.value
              : { data: [], error: stgSettled.reason };
          const tplRes =
            tplSettled.status === "fulfilled"
              ? tplSettled.value
              : { data: [], error: tplSettled.reason };

          const errors: string[] = [];
          const criticalErrors: string[] = [];
          const failedSources = new Set<string>();

          const addError = (label: string, result: { error?: unknown }, isCritical = false) => {
            if (!result.error) return;
            const errorMsg =
              result.error instanceof Error ? result.error.message : String(result.error);
            const message = `${label}: ${errorMsg}`;

            // Detect missing tables or permission errors
            const isTableMissing =
              errorMsg.toLowerCase().includes("relation") ||
              errorMsg.toLowerCase().includes("does not exist");
            const isPermissionDenied =
              errorMsg.toLowerCase().includes("permission") ||
              errorMsg.toLowerCase().includes("not found");

            if (isTableMissing || isPermissionDenied) {
              failedSources.add(label.toLowerCase());
            }

            if (isCritical) {
              criticalErrors.push(message);
              console.error("[admin.dashboard] Critical data fetch failed", { label, error: result.error });
            }
            errors.push(message);
          };

          // Critical data
          addError("businesses", bizRes, true);
          addError("bookings", bkRes, true);

          // Non-critical data
          addError("reviews", rvRes);
          addError("promotions", prRes);
          addError("coupons", couRes);
          addError("support tickets", tkRes);
          addError("VIP candidates", vipRes);
          addError("audit log", auRes);
          addError("banners", bnRes);
          addError("categories", catRes);
          addError("settings", stgRes);
          addError("notification templates", tplRes);

          if (errors.length) {
            console.warn("Admin dashboard data load status:", {
              total: errors.length,
              critical: criticalErrors.length,
              failedSources: Array.from(failedSources),
            });
          }

          const bizFromDb = bizRes.data ?? [];
          const approvedBusinessCount = (bizFromDb ?? []).filter((item: any) => ["approved", "active", "published"].includes(String(item.status ?? "").toLowerCase())).length;
          let recoveredBusinessCount = 0;
          const hasBusinessFetchError = Boolean(bizRes.error);
          const shouldRecover = (forceRecovery || !bizFromDb.length || approvedBusinessCount === 0 || hasBusinessFetchError) && usingServiceKey;

          console.info("[admin.dashboard] business snapshot", {
            dbBusinessCount: bizFromDb.length,
            recoveryBusinessesCount: recoveryBusinesses.length,
            hasBusinessFetchError,
            forceRecovery,
            usingServiceKey,
            failedSources: Array.from(failedSources),
            approvedCount: approvedBusinessCount,
          });

          if (shouldRecover) {
            const demoRecovery = await seedDemoBusinessesIfNeeded(adminClient);
            if (!demoRecovery.error && demoRecovery.inserted > 0) {
              console.info("[admin.dashboard] demo recovery seed applied", { inserted: demoRecovery.inserted });
            }

            const recovery = await recoverMissingBusinesses(adminClient, recoveryBusinesses);
            recoveredBusinessCount = recovery.inserted + demoRecovery.inserted;

            if (recovery.error) {
              console.error("[admin.dashboard] recovery seed failed", {
                error: recovery.error,
                recoveryBusinessesCount: recoveryBusinesses.length,
                dbBusinessCount: bizFromDb.length,
              });
            } else {
              console.info("[admin.dashboard] recovery seed completed", {
                inserted: recovery.inserted,
                recoveryBusinessesCount: recoveryBusinesses.length,
              });
            }

            const refreshed = await client
              .from("businesses")
              .select("id,name,category,city,status,is_vip,owner_id,created_at,rating,reviews_count,license_expires_at,verified_tier,verified,badges")
              .order("created_at", { ascending: false });

            if (refreshed.error) {
              console.error("[admin.dashboard] refresh after recovery failed", refreshed.error);
            } else {
              bizRes.data = refreshed.data ?? [];
              console.info("[admin.dashboard] final DB business count", {
                finalBusinessCount: (refreshed.data ?? []).length,
                recoveredBusinessCount,
              });
            }
          }

          const bizFromDbRecovered = bizRes.data ?? [];
          const { businesses: bizData, usedSampleFallback, dataStatus } = mergeAdminBusinessData(
            bizFromDbRecovered,
            recoveryBusinesses,
          );
          console.info("[admin.dashboard] final business render", {
            finalRenderedCount: bizData.length,
            approvedCount: bizData.filter((item: any) => ["approved", "active", "published"].includes(String(item.status ?? "").toLowerCase())).length,
            recoveredBusinessCount,
            usedSampleFallback,
            dataStatus,
          });

          const bkFromDb = bkRes.data ?? [];
          const { bookings: bkData } = resolveAdminBookingData(bkFromDb);

          // Generate better fallback data for non-critical tables
          const sampleReviews = !rvRes.data?.length
            ? sampleBusinesses.slice(0, 3).flatMap((s, idx) => [
                {
                  id: `rv_${idx}_1`,
                  business_id: s.id,
                  user_id: `user_${idx}_1`,
                  rating: 5,
                  comment: "Shumë mirë!",
                  created_at: new Date().toISOString(),
                  status: "approved",
                },
                {
                  id: `rv_${idx}_2`,
                  business_id: s.id,
                  user_id: `user_${idx}_2`,
                  rating: 4,
                  comment: "I mirë",
                  created_at: new Date().toISOString(),
                  status: "approved",
                },
              ])
            : [];

          const sampleCoupons = !couRes.data?.length
            ? sampleBusinesses.slice(0, 2).map((s, idx) => ({
                id: `cpn_${idx}`,
                business_id: s.id,
                code: `PROMO${idx + 1}`,
                title: `Zbritje ${(idx + 1) * 10}%`,
                description: `Zbritje për ${s.name}`,
                coupon_type: "percentage" as const,
                value: (idx + 1) * 10,
                max_uses: 100,
                used_count: 10 + idx * 5,
                assigned_user_id: null,
                starts_at: new Date().toISOString(),
                ends_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                is_active: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }))
            : [];

          const sampleTickets = !tkRes.data?.length
            ? [
                {
                  id: "tk_1",
                  user_id: "user_1",
                  subject: "Problem me aplikacionin",
                  message: "...",
                  status: "open",
                  priority: "high",
                  category: "bug",
                  admin_response: null,
                  created_at: new Date().toISOString(),
                },
                {
                  id: "tk_2",
                  user_id: "user_2",
                  subject: "Kërkesë për feature",
                  message: "...",
                  status: "in_progress",
                  priority: "medium",
                  category: "feature",
                  admin_response: null,
                  created_at: new Date().toISOString(),
                },
              ]
            : [];

          const businessNameMap = new Map((bizData ?? []).map((business: any) => [String(business.id), business]));
          const bookingUserIds = Array.from(
            new Set((bkData ?? []).map((booking: any) => String(booking.user_id)).filter(Boolean)),
          );

          let enrichedBookings = bkData as any[];
          if (bookingUserIds.length > 0) {
            try {
              const { data: profiles } = await client
                .from("profiles")
                .select("id, full_name, email")
                .in("id", bookingUserIds);

              const profileMap = new Map((profiles || []).map((profile: any) => [String(profile.id), profile]));
              enrichedBookings = (bkData ?? []).map((booking: any) => ({
                ...booking,
                business_name: businessNameMap.get(String(booking.business_id))?.name ?? null,
                customer_name: profileMap.get(String(booking.user_id))?.full_name ?? null,
                customer_email: profileMap.get(String(booking.user_id))?.email ?? null,
              }));
            } catch (err) {
              console.warn("Failed to enrich bookings with profile data", err);
              enrichedBookings = (bkData ?? []).map((booking: any) => ({
                ...booking,
                business_name: businessNameMap.get(String(booking.business_id))?.name ?? null,
                customer_name: null,
                customer_email: null,
              }));
            }
          } else {
            enrichedBookings = (bkData ?? []).map((booking: any) => ({
              ...booking,
              business_name: businessNameMap.get(String(booking.business_id))?.name ?? null,
              customer_name: null,
              customer_email: null,
            }));
          }

          // Enrich reviews with user profile data
          let enrichedReviews = rvRes.data?.length ? rvRes.data : sampleReviews;
          if (enrichedReviews.length > 0) {
            try {
              const { data: profiles } = await client
                .from("profiles")
                .select("id,full_name,email")
                .in(
                  "id",
                  enrichedReviews.map((r: any) => r.user_id),
                );

              const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
              enrichedReviews = enrichedReviews.map((r: any) => ({
                ...r,
                user: profileMap.get(r.user_id) || { full_name: null, email: null },
              }));
            } catch (err) {
              console.warn("Failed to enrich reviews with user profile data", err);
            }
          }

          return Response.json({
            businesses: bizData,
            bookings: enrichedBookings,
            reviews: enrichedReviews,
            promos: prRes.data ?? [],
            coupons: couRes.data?.length ? couRes.data : sampleCoupons,
            tickets: tkRes.data?.length ? tkRes.data : sampleTickets,
            vipCands: vipRes.data ?? [],
            auditLog: auRes.data ?? [],
            banners: bnRes.data ?? [],
            categories: catRes.data ?? [],
            settings: stgRes.data ?? [],
            templates: tplRes.data ?? [],
            serviceKeyMissing: !usingServiceKey,
            failedDataSources: Array.from(failedSources),
            dataStatus: {
              businesses: dataStatus.businesses,
              bookings: bkFromDb.length > 0 ? "loaded" : "using_sample",
              reviews: rvRes.data?.length ? "loaded" : "using_sample",
              coupons: couRes.data?.length ? "loaded" : "using_sample",
              tickets: tkRes.data?.length ? "loaded" : "using_sample",
            },
            errors,
            setupGuide: !usingServiceKey
              ? "To enable full features, add SUPABASE_SERVICE_ROLE_KEY to .env and restart the app"
              : null,
            usedSampleFallback,
            recoveredBusinessCount,
          });
        } catch (err) {
          console.error("Admin dashboard route error", err);
          const message = err instanceof Error ? err.message : String(err);
          return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
