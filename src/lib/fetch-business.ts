import { supabase } from "@/integrations/supabase/client";
import { getPublicBusinessFallback } from "@/lib/public-business-fallback";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isBusinessRefUuid(ref: string) {
  return UUID_RE.test(ref);
}

export function canUseDatabaseBusinessId(ref: string) {
  return isBusinessRefUuid(ref.trim());
}

/** Ngarkon biznesin për faqe publike (rezervim, profil). Pranon UUID ose slug. */
export async function fetchBusinessByRef(ref: string) {
  const trimmed = ref.trim();
  if (!trimmed) return { data: null, error: new Error("Mungon identifikuesi i biznesit") };

  const run = (column: "id" | "slug", value: string) =>
    supabase.from("businesses").select("*").eq(column, value).maybeSingle();

  const fallbackBusiness = getPublicBusinessFallback().find((item) => item.slug === trimmed || item.id === trimmed);

  if (isBusinessRefUuid(trimmed)) {
    const byId = await run("id", trimmed);
    if (byId.data) return byId;

    const bySlug = await run("slug", trimmed);
    if (bySlug.data) return bySlug;

    if (fallbackBusiness) return { data: fallbackBusiness, error: null };

    return { data: null, error: new Error("Biznesi nuk u gjet në bazën e të dhënave") };
  }

  const bySlug = await run("slug", trimmed);
  if (bySlug.data) return bySlug;

  const byId = await run("id", trimmed);
  if (byId.data) return byId;

  if (fallbackBusiness) return { data: fallbackBusiness, error: null };

  return { data: null, error: new Error("Biznesi nuk u gjet në bazën e të dhënave") };
}
