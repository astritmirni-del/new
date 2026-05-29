import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createUserClient, getSupabaseEnv, tryCreateServiceClient } from "@/lib/supabase-admin";

function anonClient() {
  const { url, anon } = getSupabaseEnv();
  if (!url || !anon) return null;
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const Route = createFileRoute("/api/business/view")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          const { businessId, userId } = body as { businessId?: string; userId?: string };
          if (!businessId) return new Response("businessId required", { status: 400 });
          const client = tryCreateServiceClient() ?? anonClient();
          if (!client) return new Response(JSON.stringify({ success: false }), { status: 500 });
          const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null;
          await client.from("business_profile_views").insert([
            { business_id: businessId, user_id: userId || null, viewer_ip: ip },
          ]);
          return new Response(JSON.stringify({ success: true }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error(err);
          return new Response(JSON.stringify({ success: false }), { status: 500 });
        }
      },
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const businessId = url.searchParams.get("businessId");
          if (!businessId) return new Response("businessId required", { status: 400 });

          const auth = request.headers.get("authorization") || request.headers.get("Authorization");
          const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
          if (!token) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
          }

          const userClient = createUserClient(token);
          const { data: biz } = await userClient
            .from("businesses")
            .select("owner_id")
            .eq("id", businessId)
            .maybeSingle();
          if (!biz) return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });

          const { data: roles } = await userClient.from("user_roles").select("role");
          const isStaff = (roles ?? []).some((r) => r.role === "admin" || r.role === "moderator");
          const { data: { user } } = await userClient.auth.getUser();
          const isOwner = user?.id === biz.owner_id;
          if (!isOwner && !isStaff) {
            return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
          }

          const db = tryCreateServiceClient() ?? userClient;
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          const { count, error } = await db
            .from("business_profile_views")
            .select("id", { count: "exact", head: true })
            .eq("business_id", businessId)
            .gte("created_at", start.toISOString());
          if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
          return new Response(JSON.stringify({ count: count ?? 0 }), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (err) {
          console.error(err);
          return new Response(JSON.stringify({ error: "Internal" }), { status: 500 });
        }
      },
    },
  },
});
