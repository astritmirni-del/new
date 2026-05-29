import type { PostgrestSingleResponse } from "@supabase/supabase-js";

/** Select profiles me fallback kur kolonat e reja nuk janë migruar ende në Supabase. */
export async function fetchProfilesForAdmin(
  query: (select: string) => any,
): Promise<PostgrestSingleResponse<Record<string, unknown>[]>> {
  const attempts = [
    "id, full_name, phone, vip_tier, trust_score, city, account_type, created_at, email_confirmed_at, banned_until, email",
    "id, full_name, phone, vip_tier, trust_score, city, account_type, created_at, email",
    "id, full_name, phone, vip_tier, trust_score, city, account_type, created_at",
  ];
  let last: PostgrestSingleResponse<Record<string, unknown>[]> | null = null;
  for (const select of attempts) {
    const res = await query(select);
    last = res;
    if (!res.error) return res;
    const msg = res.error.message.toLowerCase();
    if (!msg.includes("does not exist") && !msg.includes("column")) return res;
  }
  return last!;
}
