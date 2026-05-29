import { createFileRoute } from "@tanstack/react-router";
import { requirePlatformStaff } from "@/lib/admin-api-auth";
import { createUserClient, tryCreateServiceClient } from "@/lib/supabase-admin";

function levenshtein(a: string, b: string) {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

function suggest(query: string, terms: string[]) {
  const normalizedQuery = query.toLowerCase();
  return terms
    .map((term) => ({ term, score: levenshtein(normalizedQuery, term.toLowerCase()) }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 5)
    .map((item) => item.term);
}

export const Route = createFileRoute("/api/admin/search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const guard = await requirePlatformStaff(request);
        if (!guard.ok) return guard.res;

        const url = new URL(request.url);
        const query = url.searchParams.get("q")?.trim();
        if (!query) return new Response("Query required", { status: 400 });

        const auth = request.headers.get("authorization") || request.headers.get("Authorization");
        const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
        const client = tryCreateServiceClient() ?? (token ? createUserClient(token) : null);
        if (!client) {
          return new Response("Supabase configuration missing", { status: 503 });
        }

        const ilike = `%${query}%`;
        const [bizRes, profileRes, serviceRes, productRes] = await Promise.all([
          client.from("businesses").select("id,name,category,city,status,slug,owner_id").or(`name.ilike.${ilike},category.ilike.${ilike},city.ilike.${ilike},address.ilike.${ilike},description.ilike.${ilike}`).limit(100),
          client.from("profiles").select("id,full_name,phone,city,account_type,language,referral_code").or(`full_name.ilike.${ilike},phone.ilike.${ilike},city.ilike.${ilike}`).limit(100),
          client.from("services").select("id,name,business_id").or(`name.ilike.${ilike},description.ilike.${ilike}`).limit(100),
          client.from("business_products").select("id,name,business_id,category,description").or(`name.ilike.${ilike},category.ilike.${ilike},description.ilike.${ilike}`).limit(100),
        ]);

        if (bizRes.error || profileRes.error || serviceRes.error || productRes.error) {
          return new Response("Search failed", { status: 500 });
        }

        const businesses = (bizRes.data ?? []) as Array<Record<string, unknown>>;
        const users = (profileRes.data ?? []) as Array<Record<string, unknown>>;
        const services = (serviceRes.data ?? []) as Array<Record<string, unknown>>;
        const products = (productRes.data ?? []) as Array<Record<string, unknown>>;

        const suggestions: string[] = [];
        if (!businesses.length && !users.length && !services.length && !products.length) {
          const [nameRes, userNameRes, productNameRes, serviceNameRes] = await Promise.all([
            client.from("businesses").select("name").limit(200),
            client.from("profiles").select("full_name").limit(200),
            client.from("business_products").select("name").limit(200),
            client.from("services").select("name").limit(200),
          ]);
          const terms = [
            ...(nameRes.data ?? []).map((item: any) => String(item.name)),
            ...(userNameRes.data ?? []).map((item: any) => String(item.full_name)),
            ...(productNameRes.data ?? []).map((item: any) => String(item.name)),
            ...(serviceNameRes.data ?? []).map((item: any) => String(item.name)),
          ].filter(Boolean);
          suggestions.push(...suggest(query, terms));
        }

        // Attach business names to service/product results
        const businessIds = Array.from(new Set([...services, ...products].map((item: any) => String(item.business_id))));
        let businessNames: Record<string, string> = {};
        if (businessIds.length) {
          const { data: bizNames } = await client.from("businesses").select("id,name").in("id", businessIds);
          businessNames = Object.fromEntries(((bizNames ?? []) as Array<{ id: string; name: string }>).map((b) => [b.id, b.name]));
        }
        const servicesWithBusiness = services.map((item) => ({ ...item, business_name: businessNames[String(item.business_id)] ?? "" }));
        const productsWithBusiness = products.map((item) => ({ ...item, business_name: businessNames[String(item.business_id)] ?? "" }));

        return Response.json({
          businesses,
          users,
          services: servicesWithBusiness,
          products: productsWithBusiness,
          suggestions,
        });
      },
    },
  },
});
