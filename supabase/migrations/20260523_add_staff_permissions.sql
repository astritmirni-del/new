-- Add jsonb permissions column to staff so businesses can assign granular access
ALTER TABLE IF EXISTS public.staff
ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.staff.permissions IS 'Array of permission keys granted to this staff user, e.g. ["manage_promotions","view_reports","scan_coupons"]';
