import { createFileRoute } from "@tanstack/react-router";
import { requirePlatformAdmin, requirePlatformStaff } from "@/lib/admin-api-auth";
import { createUserClient, tryCreateServiceClient } from "@/lib/supabase-admin";
import { fetchProfilesForAdmin } from "@/lib/profile-query";

async function listUsersFromProfiles(staffToken: string) {
  const client = createUserClient(staffToken);
  const [profRes, { data: roles, error: re }] = await Promise.all([
    fetchProfilesForAdmin((select) =>
      client.from("profiles").select(select).order("created_at", { ascending: false }).limit(1000) as any,
    ),
    client.from("user_roles").select("user_id, role"),
  ]);
  const { data: profs, error: pe } = profRes;
  if (pe) throw pe;
  if (re) throw re;

  const roleMap = new Map<string, string[]>();
  (roles ?? []).forEach((r) => {
    const list = roleMap.get(r.user_id) ?? [];
    list.push(r.role);
    roleMap.set(r.user_id, list);
  });

  const users = (profs ?? []).map((p: any) => ({
    id: p.id,
    email: p.email ?? null,
    created_at: p.created_at,
    last_sign_in_at: null as string | null,
    email_confirmed_at: p.email_confirmed_at ?? null,
    phone_confirmed_at: null as string | null,
    banned_until: null as string | null,
    roles: roleMap.get(p.id) ?? ["user"],
    profile: {
      full_name: p.full_name,
      phone: p.phone,
      vip_tier: p.vip_tier,
      trust_score: p.trust_score,
      city: p.city,
      account_type: p.account_type,
    },
  }));

  return Response.json({ users, source: "profiles" as const });
}

export const Route = createFileRoute("/api/admin/users")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requirePlatformStaff(request);
        if (!guard.ok) return guard.res;

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";

        const url = new URL(request.url);
        const singleId = url.searchParams.get("id");

        const admin = tryCreateServiceClient();

        if (!admin) {
          if (singleId) {
            const client = createUserClient(token);
            const { data: profile, error } = await client.from("profiles").select("*").eq("id", singleId).maybeSingle();
            if (error || !profile) return new Response(error?.message || "Not found", { status: 404 });
            const { data: roles } = await client.from("user_roles").select("role").eq("user_id", singleId);
            return Response.json({
              user: {
                id: profile.id,
                email: profile.email,
                created_at: profile.created_at,
                last_sign_in_at: null,
                email_confirmed_at: profile.email_confirmed_at ?? null,
                phone_confirmed_at: null,
                banned_until: null,
                roles: (roles ?? []).map((r) => r.role),
                profile,
              },
              source: "profiles",
            });
          }
          try {
            return await listUsersFromProfiles(token);
          } catch (e) {
            return new Response(
              JSON.stringify({
                error: (e as Error).message,
                hint: "Shto SUPABASE_SERVICE_ROLE_KEY në .env ose ekzekuto migrimin e email në profiles.",
              }),
              { status: 500, headers: { "Content-Type": "application/json" } },
            );
          }
        }

        if (singleId) {
          const { data, error } = await admin.auth.admin.getUserById(singleId);
          if (error || !data?.user) return new Response(error?.message || "Not found", { status: 404 });
          const u = data.user;
          const [{ data: roleRows }, { data: profile }] = await Promise.all([
            admin.from("user_roles").select("role").eq("user_id", u.id),
            admin.from("profiles").select("*").eq("id", u.id).maybeSingle(),
          ]);
          return Response.json({
            user: {
              id: u.id,
              email: u.email ?? profile?.email ?? null,
              phone: u.phone,
              created_at: u.created_at,
              last_sign_in_at: u.last_sign_in_at,
              email_confirmed_at: u.email_confirmed_at ?? profile?.email_confirmed_at ?? null,
              phone_confirmed_at: u.phone_confirmed_at ?? null,
              banned_until: (u as unknown as { banned_until?: string | null }).banned_until ?? null,
              roles: (roleRows ?? []).map((r) => r.role),
              profile: profile ?? null,
            },
            source: "auth",
          });
        }

        const { data: list, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (error) {
          try {
            return await listUsersFromProfiles(token);
          } catch (e) {
            return new Response(error.message, { status: 500 });
          }
        }

        const ids = list.users.map((u) => u.id);
        const [{ data: roleRows }, { data: profiles }] = await Promise.all([
          admin.from("user_roles").select("user_id, role").in("user_id", ids),
          admin
            .from("profiles")
            .select("id, full_name, phone, email, vip_tier, trust_score, city, account_type, banned_until")
            .in("id", ids),
        ]);

        const users = list.users.map((u) => {
          const prof = (profiles ?? []).find((p) => p.id === u.id);
          return {
          id: u.id,
          email: u.email ?? prof?.email ?? null,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          email_confirmed_at: u.email_confirmed_at ?? null,
          phone_confirmed_at: u.phone_confirmed_at ?? null,
          banned_until:
            u.banned_until ??
            (prof as { banned_until?: string | null } | undefined)?.banned_until ??
            null,
          roles: (roleRows ?? []).filter((r) => r.user_id === u.id).map((r) => r.role),
          profile: prof ?? null,
        };
        });
        return Response.json({ users, source: "auth" });
      },

      POST: async ({ request }) => {
        const guard = await requirePlatformAdmin(request);
        if (!guard.ok) return guard.res;

        const admin = tryCreateServiceClient();
        if (!admin) {
          return new Response(
            JSON.stringify({ error: "SUPABASE_SERVICE_ROLE_KEY mungon — shtoje në .env për krijim përdoruesish." }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }

        const ALLOWED_ROLES = ["admin", "moderator", "business_owner", "business_staff", "vip_user", "user"] as const;
        type AllowedRole = (typeof ALLOWED_ROLES)[number];
        const body = (await request.json()) as { action: "grant" | "revoke"; userId: string; role: AllowedRole };
        if (!body?.userId || !body?.role || !body?.action || !ALLOWED_ROLES.includes(body.role)) {
          return new Response("Bad request", { status: 400 });
        }

        if (body.action === "grant") {
          const { error } = await admin
            .from("user_roles")
            .upsert({ user_id: body.userId, role: body.role }, { onConflict: "user_id,role" });
          if (error) return new Response(error.message, { status: 500 });
        } else {
          const { error } = await admin
            .from("user_roles")
            .delete()
            .eq("user_id", body.userId)
            .eq("role", body.role);
          if (error) return new Response(error.message, { status: 500 });
        }
        return Response.json({ ok: true });
      },

      PATCH: async ({ request }) => {
        const guard = await requirePlatformAdmin(request);
        if (!guard.ok) return guard.res;

        const admin = tryCreateServiceClient();
        if (!admin) {
          return new Response(
            JSON.stringify({ error: "SUPABASE_SERVICE_ROLE_KEY mungon për reset/suspend." }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        }

        const body = (await request.json()) as {
          action: "reset_password" | "suspend" | "unsuspend";
          userId: string;
          password?: string;
          bannedUntil?: string | null;
        };

        if (!body?.userId || !body?.action) {
          return new Response("Bad request", { status: 400 });
        }
        if (body.userId === guard.userId && body.action === "suspend") {
          return new Response("Cannot suspend self", { status: 400 });
        }

        if (body.action === "reset_password") {
          if (!body.password || body.password.length < 8) {
            return new Response("Password must be at least 8 characters", { status: 400 });
          }
          const { error } = await admin.auth.admin.updateUserById(body.userId, {
            password: body.password,
          });
          if (error) return new Response(error.message, { status: 500 });
          return Response.json({ ok: true });
        }

        const banDuration =
          body.action === "suspend" ? "720h" : body.action === "unsuspend" ? "none" : undefined;
        if (banDuration === undefined) {
          return new Response("Bad request", { status: 400 });
        }
        const { data: updated, error } = await admin.auth.admin.updateUserById(body.userId, {
          ban_duration: banDuration,
        });
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        const bannedUntil = updated.user?.banned_until ?? null;
        const { error: profileErr } = await admin
          .from("profiles")
          .update({ banned_until: bannedUntil })
          .eq("id", body.userId);
        if (profileErr && !profileErr.message.toLowerCase().includes("does not exist")) {
          return new Response(JSON.stringify({ error: profileErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
        return Response.json({ ok: true, banned_until: bannedUntil });
      },

      DELETE: async ({ request }) => {
        const guard = await requirePlatformAdmin(request);
        if (!guard.ok) return guard.res;

        const admin = tryCreateServiceClient();
        if (!admin) {
          return new Response(JSON.stringify({ error: "SUPABASE_SERVICE_ROLE_KEY mungon për fshirje." }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
          });
        }

        const body = (await request.json()) as { userId: string };
        if (!body?.userId) return new Response("Bad request", { status: 400 });
        if (body.userId === guard.userId) return new Response("Cannot delete self", { status: 400 });
        const { error } = await admin.auth.admin.deleteUser(body.userId);
        if (error) return new Response(error.message, { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});
