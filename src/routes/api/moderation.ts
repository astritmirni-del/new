import { createFileRoute } from "@tanstack/react-router";
import { createUserClient, tryCreateServiceClient } from "@/lib/supabase-admin";

export const Route = createFileRoute("/api/moderation")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const type = url.searchParams.get("type") || "reviews";
        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
        const isModerator = !!(await admin.rpc("has_role", { _user_id: userId, _role: "moderator" as const }));
        if (!isPlatformAdmin && !isModerator) return new Response("Forbidden", { status: 403 });

        if (type === "reviews") {
          const { data, error } = await admin.from("reviews").select("*").eq("status", "pending").order("created_at", { ascending: false }).limit(200);
          if (error) return new Response(error.message, { status: 500 });
          return Response.json({ reviews: data ?? [] });
        }

        return new Response("Invalid type", { status: 400 });
      },

      PATCH: async ({ request }) => {
        const body = await request.json() as { action: "approve" | "reject"; review_id: string; reason?: string };
        if (!body?.action || !body?.review_id) return new Response("Missing parameters", { status: 400 });

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
        const isModerator = !!(await admin.rpc("has_role", { _user_id: userId, _role: "moderator" as const }));
        if (!isPlatformAdmin && !isModerator) return new Response("Forbidden", { status: 403 });

        const { data: review, error: revErr } = await admin.from("reviews").select("*").eq("id", body.review_id).maybeSingle();
        if (revErr) return new Response(revErr.message, { status: 500 });
        if (!review) return new Response("Review not found", { status: 404 });

        const newStatus = body.action === "approve" ? "approved" : "rejected";
        const { data: updated, error: updErr } = await admin.from("reviews").update({ status: newStatus, admin_response: body.reason ?? null, responded_at: new Date().toISOString() }).eq("id", body.review_id).select("*").single();
        if (updErr) return new Response(updErr.message, { status: 500 });

        // audit log
        await admin.from("business_audit_log").insert([{ business_id: review.business_id, actor_id: userId, action: `review:${body.action}`, new_status: newStatus, reason: body.reason ?? null }]);

        return Response.json({ review: updated });
      },
    },
  },
});
