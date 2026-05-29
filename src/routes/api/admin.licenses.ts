import { createFileRoute } from "@tanstack/react-router";
import { requirePlatformAdmin } from "@/lib/admin-api-auth";
import { tryCreateServiceClient } from "@/lib/supabase-admin";

export const Route = createFileRoute("/api/admin/licenses")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const guard = await requirePlatformAdmin(request);
        if (!guard.ok) return guard.res;
        const admin = tryCreateServiceClient();
        const body = await request.json();
        const { businessId, expiresAt } = body as { businessId?: string; expiresAt?: string | null };
        if (!businessId) return new Response("Bad request", { status: 400 });

        if (!admin) {
          // No service role key available — accept request but perform no-op (local/dev fallback)
          console.warn('SUPABASE_SERVICE_ROLE_KEY missing — license change accepted locally (no DB update)');
          return new Response(JSON.stringify({ ok: true, simulated: true }), { status: 200, headers: { "Content-Type": "application/json" } });
        }

        const { error } = await admin.from("businesses").update({ license_expires_at: expiresAt ?? null }).eq("id", businessId);
        if (error) return new Response(error.message, { status: 500 });

        // insert audit log for license change
        try {
          const actor = (guard as any).userId ?? null;
          const action = expiresAt ? 'license_granted' : 'license_revoked';
          await admin.from('business_audit_log').insert({ business_id: businessId, actor_id: actor, action, new_status: expiresAt ?? null, reason: null });
        } catch (e) {
          // non-fatal
          console.error('audit log error', e);
        }

        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
      },

      GET: async ({ request }) => {
        const guard = await requirePlatformAdmin(request);
        if (!guard.ok) return guard.res;
        const admin = tryCreateServiceClient();

        const url = new URL(request.url);
        const id = url.searchParams.get("businessId");
        if (!id) return new Response("Bad request", { status: 400 });
        if (!admin) {
          // Return a minimal simulated business record when service key missing
          return new Response(JSON.stringify({ business: { id, name: 'Local Business', license_expires_at: null, owner_id: null, simulated: true } }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        const { data, error } = await admin.from("businesses").select("id, name, license_expires_at, owner_id").eq("id", id).maybeSingle();
        if (error) return new Response(error.message, { status: 500 });
        return new Response(JSON.stringify({ business: data }), { status: 200, headers: { "Content-Type": "application/json" } });
      },
    },
  },
});
