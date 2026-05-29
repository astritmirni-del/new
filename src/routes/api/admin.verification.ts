import { createFileRoute } from "@tanstack/react-router";
import { saveLocalVerificationOverride, type VerificationTier } from "@/lib/verification";
import { jsonResponse, withRateLimit } from "@/lib/api-guard";
import { requirePlatformStaff } from "@/lib/admin-api-auth";
import { tryCreateServiceClient } from "@/lib/supabase-admin";

const ALLOWED_TIERS = ["unverified", "blue", "gold"] as const;

export const Route = createFileRoute("/api/admin/verification")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const limited = withRateLimit(request);
        if (limited) return limited;

        const guard = await requirePlatformStaff(request);
        if (!guard.ok) return guard.res;

        const adminClient = tryCreateServiceClient();
        if (!adminClient) {
          return jsonResponse({ error: "Service role unavailable for database verification update" }, 503);
        }

        let body: { target?: "business" | "user"; id?: string; tier?: VerificationTier };
        try {
          body = (await request.json()) as typeof body;
        } catch {
          return jsonResponse({ error: "JSON i pavlefshëm" }, 400);
        }

        const target = body?.target;
        const id = typeof body?.id === "string" ? body.id.trim() : "";
        const tier = body?.tier;

        if (!target || !id || !tier || !ALLOWED_TIERS.includes(tier)) {
          return jsonResponse({ error: "target, id dhe tier (unverified|blue|gold) kërkohen" }, 400);
        }

        const normalizedTier = tier === "unverified" ? null : tier;
        const verificationLabel = normalizedTier === "gold" ? "gold_badge" : normalizedTier === "blue" ? "blue_badge" : "no_badge";
        const badges = normalizedTier === "gold" ? ["verified_gold"] : normalizedTier === "blue" ? ["verified_blue"] : [];

        if (target === "business") {
          const { error } = await adminClient
            .from("businesses")
            .update({
              verified_tier: normalizedTier,
              verified: normalizedTier !== null,
              badges,
              verification: verificationLabel,
              updated_at: new Date().toISOString(),
            })
            .eq("id", id);

          if (error) {
            return jsonResponse({ error: error.message }, 500);
          }
        } else {
          const { error } = await adminClient
            .from("profiles")
            .update({
              verification_tier: normalizedTier,
              is_verified: normalizedTier !== null,
              badges,
              verification: verificationLabel,
              updated_at: new Date().toISOString(),
            })
            .eq("id", id);

          if (error) {
            return jsonResponse({ error: error.message }, 500);
          }
        }

        saveLocalVerificationOverride(target, id, tier);
        return jsonResponse({ ok: true, tier, target, id, persisted: true });
      },
    },
  },
});
