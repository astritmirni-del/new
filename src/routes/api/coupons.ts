import { createFileRoute } from "@tanstack/react-router";
import { createUserClient, tryCreateServiceClient } from "@/lib/supabase-admin";
import { requirePlatformStaff } from "@/lib/admin-api-auth";

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function randomCouponCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export const Route = createFileRoute("/api/coupons")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const businessId = url.searchParams.get("business_id");
        const assignedUserId = url.searchParams.get("assigned_user_id");
        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const [{ data: isAdmin }, { data: hasBusinessAccess }] = await Promise.all([
          admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }),
          businessId
            ? admin.rpc("has_business_access", { _business_id: businessId, _permission: "manage_promotions", _user_id: userId })
            : Promise.resolve({ data: false as boolean | null }),
        ]);

        const canSeeBusiness = businessId && (isAdmin || hasBusinessAccess);
        const canSeeOwn = assignedUserId === userId || isAdmin;

        if (!businessId && !assignedUserId) {
          return new Response("Business ID or assigned_user_id required", { status: 400 });
        }
        if (businessId && !canSeeBusiness) {
          return new Response("Forbidden", { status: 403 });
        }
        if (assignedUserId && !canSeeOwn) {
          return new Response("Forbidden", { status: 403 });
        }

        const query = admin.from("coupons").select("*").order("created_at", { ascending: false });
        if (businessId) query.eq("business_id", businessId);
        if (assignedUserId) query.eq("assigned_user_id", assignedUserId);

        const { data, error } = await query;
        if (error) return new Response(error.message, { status: 500 });
        return Response.json(data ?? []);
      },

      POST: async ({ request }) => {
        const body = (await request.json()) as {
          action: "create" | "redeem";
          business_id?: string;
          title?: string;
          description?: string;
          coupon_type?: "percentage" | "fixed";
          value?: number;
          max_uses?: number;
          assigned_user_id?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          code?: string;
          barcode_data?: string | null;
          coupon_code?: string;
        };

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });

        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        if (body.action === "create") {
          if (!body.business_id || !body.value || !body.coupon_type) {
            return new Response("Missing required coupon fields", { status: 400 });
          }

          const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
          // Allow either manage_promotions (business admin) or scan_coupons (staff with scanning permission)
          const hasManagePromotions = !!(await admin.rpc("has_business_access", { _business_id: body.business_id, _permission: "manage_promotions", _user_id: userId }));
          const hasScanPermission = !!(await admin.rpc("has_business_access", { _business_id: body.business_id, _permission: "scan_coupons", _user_id: userId }));
          if (!isPlatformAdmin && !hasManagePromotions && !hasScanPermission) {
            return new Response("Forbidden", { status: 403 });
          }

          const code = normalizeCode(body.code ?? randomCouponCode());
          const { data, error } = await admin.from("coupons").insert([
            {
              business_id: body.business_id,
              created_by: userId,
              assigned_user_id: body.assigned_user_id || null,
              code,
              title: body.title || null,
              description: body.description || null,
              coupon_type: body.coupon_type,
              value: body.value,
              max_uses: body.max_uses ?? 1,
              barcode_data: body.barcode_data || null,
              starts_at: body.starts_at || null,
              ends_at: body.ends_at || null,
              is_active: true,
            },
          ]).select("*").single();
          if (error) return new Response(error.message, { status: 500 });
          return Response.json({ coupon: data });
        }

        if (body.action === "redeem") {
          if (!body.coupon_code || !body.business_id) {
            return new Response("Coupon code and business_id are required", { status: 400 });
          }
          const code = normalizeCode(body.coupon_code);
          const { data: coupon, error: couponErr } = await admin
            .from("coupons")
            .select("*")
            .eq("code", code)
            .maybeSingle();
          if (couponErr) return new Response(couponErr.message, { status: 500 });
          if (!coupon) return new Response("Kuponi nuk u gjet", { status: 404 });
          if (coupon.business_id !== body.business_id) {
            return new Response("Kuponi nuk është i vlefshëm për këtë biznes", { status: 400 });
          }
          if (!coupon.is_active) {
            return new Response("Kuponi nuk është aktiv", { status: 400 });
          }
          const now = new Date();
          if (coupon.starts_at && new Date(coupon.starts_at) > now) {
            return new Response("Kuponi nuk ka filluar ende", { status: 400 });
          }
          if (coupon.ends_at && new Date(coupon.ends_at) < now) {
            return new Response("Kuponi ka skaduar", { status: 400 });
          }
          if (coupon.used_count >= coupon.max_uses) {
            return new Response("Kuponi është përdorur", { status: 400 });
          }

          const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
          const hasBusinessAccess = !!(await admin.rpc("has_business_access", { _business_id: body.business_id, _permission: "manage_promotions", _user_id: userId }));
          if (!isPlatformAdmin && !hasBusinessAccess) {
            return new Response("Forbidden", { status: 403 });
          }

          // Mark coupon as used and remove assignment from the user's account
          const { data: updatedCoupon, error: updateError } = await admin.from("coupons").update({
            used_count: coupon.used_count + 1,
            is_active: coupon.used_count + 1 >= coupon.max_uses ? false : coupon.is_active,
            // Remove assignment when redeemed so it no longer appears on the user's account
            assigned_user_id: null,
            updated_at: new Date().toISOString(),
          }).eq("id", coupon.id).select("*").single();
          if (updateError) return new Response(updateError.message, { status: 500 });

          // Record redemption: user_id should be the originally assigned user if present,
          // otherwise the actor who performed the redemption.
          const redeemedUserId = coupon.assigned_user_id ?? userId;
          const { error: redemptionError } = await admin.from("coupon_redemptions").insert([{ 
            coupon_id: coupon.id,
            user_id: redeemedUserId,
            business_id: coupon.business_id,
            redeemed_by: userId,
            status: "success",
            note: "Redeemed at point of sale",
          }]);
          if (redemptionError) return new Response(redemptionError.message, { status: 500 });

          return Response.json({ valid: true, coupon: updatedCoupon });
        }

        return new Response("Invalid action", { status: 400 });
      },

      PATCH: async ({ request }) => {
        const body = (await request.json()) as {
          coupon_id?: string;
          is_active?: boolean;
          title?: string;
          description?: string;
          max_uses?: number;
          ends_at?: string | null;
          starts_at?: string | null;
          value?: number;
          coupon_type?: "percentage" | "fixed";
        };
        if (!body.coupon_id) return new Response("Coupon ID required", { status: 400 });

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });
        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const { data: coupon, error: couponErr } = await admin.from("coupons").select("*").eq("id", body.coupon_id).maybeSingle();
        if (couponErr) return new Response(couponErr.message, { status: 500 });
        if (!coupon) return new Response("Kuponi nuk u gjet", { status: 404 });

        const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
        const hasBusinessAccess = !!(await admin.rpc("has_business_access", { _business_id: coupon.business_id, _permission: "manage_promotions", _user_id: userId }));
        if (!isPlatformAdmin && !hasBusinessAccess) {
          return new Response("Forbidden", { status: 403 });
        }

        const updates: Record<string, unknown> = {};
        if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
        if (typeof body.title === "string") updates.title = body.title;
        if (typeof body.description === "string") updates.description = body.description;
        if (typeof body.max_uses === "number") updates.max_uses = body.max_uses;
        if (typeof body.value === "number") updates.value = body.value;
        if (typeof body.coupon_type === "string") updates.coupon_type = body.coupon_type;
        if (body.starts_at !== undefined) updates.starts_at = body.starts_at;
        if (body.ends_at !== undefined) updates.ends_at = body.ends_at;
        updates.updated_at = new Date().toISOString();

        const { data, error } = await admin.from("coupons").update(updates).eq("id", body.coupon_id).select("*").single();
        if (error) return new Response(error.message, { status: 500 });
        return Response.json({ coupon: data });
      },

      DELETE: async ({ request }) => {
        const url = new URL(request.url);
        const couponId = url.searchParams.get("id");
        if (!couponId) return new Response("Coupon ID required", { status: 400 });

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        if (!token) return new Response("Unauthorized", { status: 401 });

        const admin = tryCreateServiceClient();
        if (!admin) return new Response("Server configuration missing", { status: 500 });
        const client = createUserClient(token);
        const { data: authUser, error: authErr } = await client.auth.getUser();
        if (authErr || !authUser?.user) return new Response("Unauthorized", { status: 401 });
        const userId = authUser.user.id;

        const { data: coupon, error: couponErr } = await admin.from("coupons").select("*").eq("id", couponId).maybeSingle();
        if (couponErr) return new Response(couponErr.message, { status: 500 });
        if (!coupon) return new Response("Kuponi nuk u gjet", { status: 404 });

        const isPlatformAdmin = !!(await admin.rpc("has_role", { _user_id: userId, _role: "admin" as const }));
        const hasBusinessAccess = !!(await admin.rpc("has_business_access", { _business_id: coupon.business_id, _permission: "manage_promotions", _user_id: userId }));
        if (!isPlatformAdmin && !hasBusinessAccess) {
          return new Response("Forbidden", { status: 403 });
        }

        const { error } = await admin.from("coupons").delete().eq("id", couponId);
        if (error) return new Response(error.message, { status: 500 });
        return new Response(null, { status: 204 });
      },
    },
  },
});
