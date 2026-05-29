import { createFileRoute } from "@tanstack/react-router";
import { tryCreateServiceClient, createUserClient } from "@/lib/supabase-admin";

export const Route = createFileRoute("/api/admin/media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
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
        if (!isPlatformAdmin) return new Response("Forbidden", { status: 403 });

        // return banners, promotions, categories
        const [bannersRes, promosRes, catsRes, bizRes] = await Promise.all([
          admin.from("banners").select("id,title,subtitle,image_url,link,is_active,position"),
          admin.from("promotions").select("id,title,discount_percent,image_url,is_active,ends_at"),
          admin.from("app_categories").select("slug,name_sq,name_en,icon,color,image_url,sort_order"),
          admin.from("businesses").select("id,name,category,city,cover_url,status").order("name", { ascending: true }).limit(500),
        ]);

        if (bannersRes.error || promosRes.error || catsRes.error) return new Response("DB error", { status: 500 });

        return Response.json({ banners: bannersRes.data ?? [], promotions: promosRes.data ?? [], categories: catsRes.data ?? [], businesses: bizRes.data ?? [] });
      },

      POST: async ({ request }) => {
        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const body = await request.json();
        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
        if (!isPlatformAdmin) return new Response("Forbidden", { status: 403 });

        // body.action: create|update|delete, entity: banners|promotions|categories
        if (!body?.action || !body?.entity) return new Response("Missing parameters", { status: 400 });

        const entity = String(body.entity);
        const action = String(body.action);

        if (entity === "banners") {
          if (action === "upsert") {
            const payload = body.payload ?? {};
            const { id } = payload;
            if (id) {
              const { data, error } = await admin.from("banners").update(payload).eq("id", id).select().maybeSingle();
              if (error) return new Response(error.message, { status: 500 });
              return Response.json({ banner: data });
            } else {
              const { data, error } = await admin.from("banners").insert(payload).select().maybeSingle();
              if (error) return new Response(error.message, { status: 500 });
              return Response.json({ banner: data });
            }
          }
          if (action === "delete") {
            const id = body.id;
            if (!id) return new Response("Missing id", { status: 400 });
            const { error } = await admin.from("banners").delete().eq("id", id);
            if (error) return new Response(error.message, { status: 500 });
            return new Response(null, { status: 204 });
          }
        }

        if (entity === "promotions") {
          if (action === "upsert") {
            const payload = body.payload ?? {};
            const { id } = payload;
            if (id) {
              const { data, error } = await admin.from("promotions").update(payload).eq("id", id).select().maybeSingle();
              if (error) return new Response(error.message, { status: 500 });
              return Response.json({ promotion: data });
            } else {
              const { data, error } = await admin.from("promotions").insert(payload).select().maybeSingle();
              if (error) return new Response(error.message, { status: 500 });
              return Response.json({ promotion: data });
            }
          }
        }

        if (entity === "categories") {
          if (action === "upsert") {
            const payload = body.payload ?? {};
            const slug = payload.slug;
            if (!slug) return new Response("Missing slug", { status: 400 });
            const { data, error } = await admin.from("app_categories").upsert(payload, { onConflict: "slug" }).select().maybeSingle();
            if (error) return new Response(error.message, { status: 500 });
            return Response.json({ category: data });
          }
        }

        if (entity === "businesses") {
          if (action === "upsert") {
            const payload = body.payload ?? {};
            const id = payload.id;
            if (!id) return new Response("Missing business id", { status: 400 });
            const { data, error } = await admin.from("businesses").update(payload).eq("id", id).select().maybeSingle();
            if (error) return new Response(error.message, { status: 500 });
            return Response.json({ business: data });
          }
        }

        return new Response("Unsupported operation", { status: 400 });
      },
    },
  },
});
