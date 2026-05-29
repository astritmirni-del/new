import { createFileRoute } from "@tanstack/react-router";
import { tryCreateServiceClient } from "@/lib/supabase-admin";
import { getPublicBusinessFallback, isSupabaseAccessError } from "@/lib/public-business-fallback";

export const Route = createFileRoute("/api/public/businesses")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const client = tryCreateServiceClient();
          if (!client) {
            throw new Error("Service role unavailable");
          }

          const { data, error } = await client
            .from("businesses")
            .select("*")
            .order("created_at", { ascending: false });

          if (error) {
            throw error;
          }

          return new Response(JSON.stringify({ ok: true, businesses: data ?? [] }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        } catch (error) {
          if (!isSupabaseAccessError(error)) {
            return new Response(JSON.stringify({ ok: false, error: String(error) }), {
              status: 500,
              headers: { "Content-Type": "application/json" },
            });
          }

          return new Response(JSON.stringify({ ok: true, businesses: getPublicBusinessFallback(), fallback: true, reason: "Supabase access failed; using demo fallback businesses." }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
