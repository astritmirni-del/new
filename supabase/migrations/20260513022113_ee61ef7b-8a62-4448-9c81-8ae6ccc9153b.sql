-- Enable pg_trgm for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Products table
CREATE TABLE IF NOT EXISTS public.business_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  price numeric NOT NULL DEFAULT 0,
  image_url text,
  category text,
  stock integer,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.business_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Products public read"
ON public.business_products FOR SELECT
USING (is_active = true OR EXISTS (
  SELECT 1 FROM public.businesses b
  WHERE b.id = business_products.business_id AND b.owner_id = auth.uid()
) OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'moderator'::app_role));

CREATE POLICY "Owners/admin manage products"
ON public.business_products FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_products.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_products.business_id AND b.owner_id = auth.uid())
  OR has_role(auth.uid(), 'admin'::app_role)
);

CREATE TRIGGER trg_business_products_updated_at
BEFORE UPDATE ON public.business_products
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE INDEX IF NOT EXISTS idx_products_business ON public.business_products(business_id);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.business_products USING gin (name gin_trgm_ops);

-- Trigram indexes for fuzzy search
CREATE INDEX IF NOT EXISTS idx_businesses_name_trgm ON public.businesses USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_businesses_category_trgm ON public.businesses USING gin (category gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_services_name_trgm ON public.services USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_fullname_trgm ON public.profiles USING gin (full_name gin_trgm_ops);

-- Global fuzzy search RPC
CREATE OR REPLACE FUNCTION public.global_search(q text, max_results int DEFAULT 30)
RETURNS TABLE (
  kind text,
  id uuid,
  title text,
  subtitle text,
  image_url text,
  business_id uuid,
  similarity real
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH params AS (SELECT lower(coalesce(q, '')) AS qq)
  SELECT * FROM (
    SELECT 'business'::text AS kind,
           b.id, b.name AS title,
           (b.category || ' · ' || b.city) AS subtitle,
           b.cover_url AS image_url,
           b.id AS business_id,
           GREATEST(similarity(lower(b.name), (SELECT qq FROM params)),
                    similarity(lower(coalesce(b.category,'')), (SELECT qq FROM params))) AS similarity
    FROM businesses b
    WHERE b.status = 'approved'
      AND (lower(b.name) % (SELECT qq FROM params)
        OR lower(coalesce(b.category,'')) % (SELECT qq FROM params)
        OR lower(coalesce(b.city,'')) % (SELECT qq FROM params)
        OR lower(b.name) ILIKE '%' || (SELECT qq FROM params) || '%')

    UNION ALL

    SELECT 'service'::text,
           s.id, s.name AS title,
           b.name AS subtitle,
           b.cover_url AS image_url,
           b.id AS business_id,
           similarity(lower(s.name), (SELECT qq FROM params)) AS similarity
    FROM services s
    JOIN businesses b ON b.id = s.business_id AND b.status = 'approved'
    WHERE lower(s.name) % (SELECT qq FROM params)
       OR lower(s.name) ILIKE '%' || (SELECT qq FROM params) || '%'

    UNION ALL

    SELECT 'product'::text,
           p.id, p.name AS title,
           b.name AS subtitle,
           coalesce(p.image_url, b.cover_url) AS image_url,
           b.id AS business_id,
           similarity(lower(p.name), (SELECT qq FROM params)) AS similarity
    FROM business_products p
    JOIN businesses b ON b.id = p.business_id AND b.status = 'approved'
    WHERE p.is_active = true
      AND (lower(p.name) % (SELECT qq FROM params)
        OR lower(p.name) ILIKE '%' || (SELECT qq FROM params) || '%')
  ) results
  WHERE similarity > 0.15 OR title ILIKE '%' || q || '%'
  ORDER BY similarity DESC NULLS LAST
  LIMIT max_results;
$$;

GRANT EXECUTE ON FUNCTION public.global_search(text, int) TO anon, authenticated;