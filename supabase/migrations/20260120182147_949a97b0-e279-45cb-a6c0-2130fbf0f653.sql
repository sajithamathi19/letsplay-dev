-- Recreate waivers INSERT policy explicitly for anon/authenticated roles
DROP POLICY IF EXISTS "Anyone can create waivers" ON public.waivers;

CREATE POLICY "Anyone can create waivers"
ON public.waivers
AS PERMISSIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (
  terms_accepted IS TRUE
  AND length(coalesce(waiver_code, '')) > 0
  AND length(coalesce(guardian_name, '')) > 0
  AND length(coalesce(mobile_number, '')) > 0
  AND length(coalesce(parent_email, '')) > 0
  AND jsonb_typeof(participants) = 'array'
  AND jsonb_array_length(participants) > 0
  AND duration > 0
  AND length(coalesce(signature, '')) > 0
);
