-- Add license_expires_at to businesses and restrict booking updates by license
BEGIN;

ALTER TABLE IF EXISTS businesses ADD COLUMN IF NOT EXISTS license_expires_at timestamptz;

-- Insert a policy example: owners can update bookings only if their business license is active
-- This assumes bookings table has business_id and user_id columns and businesses table has owner_id

-- Remove existing policy with the same name if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'bookings_update_owner_license_check') THEN
    EXECUTE 'ALTER TABLE bookings DROP POLICY bookings_update_owner_license_check';
  END IF;
END$$;

-- Create policy: allow business owner or platform admin to update booking only when license is active
CREATE POLICY bookings_update_owner_license_check ON bookings
  FOR UPDATE
  USING (
    -- platform admin bypass (via RLS role 'admin')
    current_setting('rls.role', true) = 'admin'
    OR (
      EXISTS (
        SELECT 1 FROM businesses b WHERE b.id = bookings.business_id
          AND (
            b.license_expires_at IS NULL OR b.license_expires_at > now()
          )
      )
      AND (
        -- allow owner to update
        bookings.user_id = current_setting('rls.user_id', true)::uuid
        OR EXISTS (SELECT 1 FROM businesses b2 WHERE b2.id = bookings.business_id AND b2.owner_id = current_setting('rls.user_id', true)::uuid)
      )
    )
  );

COMMIT;
