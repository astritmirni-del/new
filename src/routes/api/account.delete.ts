import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createClient } from "@supabase/supabase-js";

// Permanently delete the calling user's account and all related data.
// Requires re-confirmation via { confirm: "DELETE" } in the body.
export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const url = process.env.SUPABASE_URL!;
        const anon = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const userClient = createClient(url, anon, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const { data: u, error } = await userClient.auth.getUser();
        if (error || !u.user) return new Response("Unauthorized", { status: 401 });

        let body: { confirm?: string } = {};
        try { body = await request.json(); } catch { /* ignore */ }
        if (body.confirm !== "DELETE") {
          return new Response("Confirmation required", { status: 400 });
        }

        const userId = u.user.id;

        // Best-effort cleanup of user-owned rows (FK with cascade where defined).
        await Promise.allSettled([
          supabaseAdmin.from("notifications").delete().eq("user_id", userId),
          supabaseAdmin.from("notification_preferences").delete().eq("user_id", userId),
          supabaseAdmin.from("push_subscriptions").delete().eq("user_id", userId),
          supabaseAdmin.from("user_roles").delete().eq("user_id", userId),
          supabaseAdmin.from("loyalty_accounts").delete().eq("user_id", userId),
          supabaseAdmin.from("ai_conversations").delete().eq("user_id", userId),
          supabaseAdmin.from("user_favorites").delete().eq("user_id", userId),
          supabaseAdmin.from("profiles").delete().eq("id", userId),
        ]);

        const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (delErr) return new Response(delErr.message, { status: 500 });

        return Response.json({ ok: true });
      },
    },
  },
});
