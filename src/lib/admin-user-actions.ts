import { supabase } from "@/integrations/supabase/client";

export type AdminUserPatchAction = "suspend" | "unsuspend" | "reset_password";

export async function patchAdminUser(payload: {
  userId: string;
  action: AdminUserPatchAction;
  password?: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    return { ok: false, message: "Nuk je i kyçur." };
  }
  const res = await fetch("/api/admin/users", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let message = "Veprimi dështoi.";
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { error?: string };
      if (json.error) message = json.error;
    } catch {
      if (text) message = text;
    }
    if (message.includes("SUPABASE_SERVICE_ROLE_KEY")) {
      message = "Mungon SUPABASE_SERVICE_ROLE_KEY në .env — pezullimi kërkon akses admin.";
    }
    return { ok: false, message };
  }
  return { ok: true };
}
