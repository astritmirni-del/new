import { useEffect, useState, createContext, useContext, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "super_admin" | "moderator" | "business_owner" | "business_staff" | "vip_user" | "user";

type AuthCtx = {
  user: User | null;
  session: Session | null;
  roles: Role[];
  accountType: "personal" | "business" | null;
  isBusiness: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  isStaff: boolean;
  isVip: boolean;
  hasRole: (role: Role) => boolean;
  hasAnyRole: (roles: Role[]) => boolean;
  loading: boolean;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [accountType, setAccountType] = useState<"personal" | "business" | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadRoles = async (userId: string) => {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      return (data?.map((r) => (r.role === "super_admin" ? "admin" : (r.role as Role)))) ?? [];
    };

    const loadAccountType = async (userId: string) => {
      const { data } = await supabase.from("profiles").select("account_type").eq("id", userId).maybeSingle();
      const t = (data as { account_type?: string } | null)?.account_type;
      return t === "business" ? "business" : "personal";
    };

    const hydrateAuth = async (sess: Session | null, evt?: string) => {
      setSession(sess);
      setUser(sess?.user ?? null);

      if (!sess?.user) {
        if (!cancelled) {
          setRoles([]);
          setAccountType(null);
          setLoading(false);
        }
        return;
      }

      let nextRoles: Role[] = [];
      let nextType: "personal" | "business" | null = null;
      try {
        const res = await Promise.all([
          loadRoles(sess.user.id),
          loadAccountType(sess.user.id),
        ]);
        nextRoles = res[0];
        nextType = res[1];
      } catch (err) {
        console.warn("useAuth: Supabase roles fetch failed; continuing without local admin fallback.", err);
        nextRoles = [];
        nextType = null;
      }
      if (cancelled) return;
      setRoles(nextRoles);
      setAccountType(nextType);
      setLoading(false);

      if (evt === "SIGNED_IN") {
        setTimeout(async () => {
          const code = (typeof window !== "undefined" && localStorage.getItem("upio_ref_code")) || "";
          if (!code) return;
          try {
            const { data: existing } = await supabase
              .from("referrals")
              .select("id")
              .eq("referred_id", sess.user.id)
              .maybeSingle();
            if (existing) {
              localStorage.removeItem("upio_ref_code");
              return;
            }
            const { data: refUser } = await supabase
              .from("profiles")
              .select("id")
              .eq("referral_code", code.toUpperCase())
              .maybeSingle();
            if (refUser && refUser.id !== sess.user.id) {
              await supabase.from("referrals").insert({
                referrer_id: refUser.id,
                referred_id: sess.user.id,
                code_used: code.toUpperCase(),
                status: "pending",
              });
            }
            localStorage.removeItem("upio_ref_code");
          } catch {}
        }, 100);
      }
    };

    const { data: sub } = supabase.auth.onAuthStateChange((evt, sess) => {
      setLoading(true);
      void hydrateAuth(sess, evt);
    });

    void supabase.auth.getSession().then(({ data: { session } }) => hydrateAuth(session));

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = roles.includes("admin") || roles.includes("super_admin");
  const isModerator = roles.includes("moderator");
  const isStaff = roles.includes("business_staff");
  const isVip = roles.includes("vip_user");
  const isBusiness =
    accountType === "business" ||
    ((roles.includes("business_owner") || isStaff) && !isAdmin && !isModerator);

  return (
    <Ctx.Provider
      value={{
        user,
        session,
        roles,
        accountType,
        isBusiness,
        isAdmin,
        isModerator,
        isStaff,
        isVip,
        hasRole: (r) => roles.includes(r),
        hasAnyRole: (rs) => rs.some((r) => roles.includes(r)),
        loading,
        signOut: async () => {
          await supabase.auth.signOut();
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(Ctx);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};