import { tryCreateServiceClient, getSupabaseEnv, createUserClient } from "@/lib/supabase-admin";

function isAdminRole(role: string | null | undefined) {
  return role === "admin" || role === "super_admin";
}

export async function resolveAdminRoleFlags(
  userClient: ReturnType<typeof createUserClient>,
  userId: string,
  admin: ReturnType<typeof tryCreateServiceClient> | null,
  user?: { app_metadata?: { roles?: string[] }; user_metadata?: { roles?: string[] } } | null,
) {
  let isAdmin = false;
  let isModerator = false;

  if (admin) {
    try {
      const [{ data: a }, { data: sa }, { data: m }] = await Promise.all([
        admin.rpc("has_role", { _user_id: userId, _role: "admin" }),
        admin.rpc("has_role", { _user_id: userId, _role: "super_admin" }),
        admin.rpc("has_role", { _user_id: userId, _role: "moderator" }),
      ]);

      isAdmin = Boolean(a || sa);
      isModerator = Boolean(m);

      if (isAdmin || isModerator) {
        return { isAdmin, isModerator };
      }
    } catch (error) {
      console.warn("[admin-api-auth] role RPC fallback failed, retrying with metadata/table checks", error);
    }
  }

  const authRoles = [
    ...(Array.isArray(user?.app_metadata?.roles) ? user.app_metadata.roles : []),
    ...(Array.isArray(user?.user_metadata?.roles) ? user.user_metadata.roles : []),
  ];

  isAdmin = authRoles.some((role) => isAdminRole(role));
  isModerator = authRoles.some((role) => role === "moderator") || isModerator;

  try {
    const { data: roles, error } = await userClient.from("user_roles").select("role").eq("user_id", userId);
    if (!error) {
      isAdmin = isAdmin || (roles ?? []).some((row: any) => isAdminRole(row.role));
      isModerator = isModerator || (roles ?? []).some((row: any) => row.role === "moderator");
    }
  } catch (error) {
    console.warn("[admin-api-auth] user_roles fallback check failed", error);
  }

  return { isAdmin, isModerator };
}

export type AdminGuard = { ok: true; userId: string; isAdmin: boolean; isModerator: boolean } | { ok: false; res: Response };

/** Validates JWT and allows platform admin or moderator. */
export async function requirePlatformStaff(request: Request): Promise<AdminGuard> {
  const auth = request.headers.get("authorization") || request.headers.get("Authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return { ok: false, res: new Response("Unauthorized", { status: 401 }) };

  const { url, anon } = getSupabaseEnv();
  if (!url || !anon) return { ok: false, res: new Response("Server Supabase config missing", { status: 500 }) };

  const userClient = createUserClient(token);
  const { data: u, error } = await userClient.auth.getUser();
  if (error || !u.user) return { ok: false, res: new Response("Unauthorized", { status: 401 }) };

  const admin = tryCreateServiceClient();
  const { isAdmin, isModerator } = await resolveAdminRoleFlags(userClient, u.user.id, admin, u.user);

  if (!isAdmin && !isModerator) {
    return { ok: false, res: new Response("Forbidden", { status: 403 }) };
  }

  return { ok: true, userId: u.user.id, isAdmin, isModerator };
}

/** Admin-only mutations (grant roles, delete users, etc.). */
export async function requirePlatformAdmin(request: Request): Promise<AdminGuard> {
  const guard = await requirePlatformStaff(request);
  if (!guard.ok) return guard;
  if (!guard.isAdmin) return { ok: false, res: new Response("Admin only", { status: 403 }) };
  return guard;
}

/**
 * Ensures the request actor has the given permission for the business (or is platform admin).
 * Returns { ok: true, userId, isAdmin } or { ok: false, res }.
 */
export async function requireBusinessPermission(request: Request, businessId: string, permission: string): Promise<AdminGuard> {
  const auth = request.headers.get("authorization") || request.headers.get("Authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return { ok: false, res: new Response("Unauthorized", { status: 401 }) };

  const { url, anon } = getSupabaseEnv();
  if (!url || !anon) return { ok: false, res: new Response("Server Supabase config missing", { status: 500 }) };

  const userClient = createUserClient(token);
  const { data: u, error } = await userClient.auth.getUser();
  if (error || !u.user) return { ok: false, res: new Response("Unauthorized", { status: 401 }) };

  const admin = tryCreateServiceClient();
  const { isAdmin, isModerator } = await resolveAdminRoleFlags(userClient, u.user.id, admin, u.user);
  let hasPermission = false;
  if (admin) {
    const { data: p } = await admin.rpc("has_business_access", { _business_id: businessId, _permission: permission, _user_id: u.user.id });
    hasPermission = !!p;
  } else {
    const { data: roles } = await userClient.from("user_roles").select("role").eq("user_id", u.user.id);
    isAdmin = (roles ?? []).some((r) => isAdminRole(r.role));
    isModerator = (roles ?? []).some((r) => r.role === "moderator");
    const { data: staffRow } = await userClient.from("staff").select("permissions").eq("user_id", u.user.id).eq("business_id", businessId).maybeSingle();
    const perms: string[] = (staffRow as any)?.permissions ?? [];
    hasPermission = perms.includes(permission) || perms.includes("view_analytics");
  }

  if (!hasPermission) {
    const { data: owned } = await userClient
      .from("businesses")
      .select("id")
      .eq("id", businessId)
      .eq("owner_id", u.user.id)
      .maybeSingle();
    if (owned) hasPermission = true;
  }

  if (!isAdmin && !isModerator && !hasPermission) {
    return { ok: false, res: new Response("Forbidden — nuk ke akses për këtë biznes", { status: 403 }) };
  }
  return { ok: true, userId: u.user.id, isAdmin, isModerator };
}
