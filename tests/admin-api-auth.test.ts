import { describe, expect, it, vi } from "vitest";
import { resolveAdminRoleFlags } from "../src/lib/admin-api-auth";

describe("resolveAdminRoleFlags", () => {
  it("falls back to auth metadata roles when the RPC and user_roles checks fail", async () => {
    const userClient = {
      from: () => ({
        select: () => ({
          eq: async () => ({ data: [] }),
        }),
      }),
    } as any;

    const admin = {
      rpc: vi.fn().mockRejectedValue(new Error("has_role RPC is unavailable")),
    } as any;

    const user = {
      id: "user-3",
      app_metadata: { roles: ["super_admin"] },
      user_metadata: {},
    } as any;

    const result = await resolveAdminRoleFlags(userClient, "user-3", admin, user);

    expect(result).toEqual({ isAdmin: true, isModerator: false });
  });

  it("falls back to user_roles when the RPC role check fails", async () => {
    const userClient = {
      from: () => ({
        select: () => ({
          eq: async () => ({ data: [{ role: "admin" }] }),
        }),
      }),
    } as any;

    const admin = {
      rpc: vi.fn().mockRejectedValue(new Error("has_role RPC is unavailable")),
    } as any;

    const result = await resolveAdminRoleFlags(userClient, "user-1", admin);

    expect(result).toEqual({ isAdmin: true, isModerator: false });
  });

  it("uses the RPC result directly when role checks succeed", async () => {
    const userClient = {
      from: vi.fn(),
    } as any;

    const admin = {
      rpc: vi
        .fn()
        .mockResolvedValueOnce({ data: true, error: null })
        .mockResolvedValueOnce({ data: false, error: null })
        .mockResolvedValueOnce({ data: false, error: null }),
    } as any;

    const result = await resolveAdminRoleFlags(userClient, "user-2", admin);

    expect(result).toEqual({ isAdmin: true, isModerator: false });
    expect(admin.rpc).toHaveBeenCalledTimes(3);
  });
});
