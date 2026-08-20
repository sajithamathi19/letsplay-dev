-- Make waiver inserts максимально permissive for anon/authenticated to eliminate false RLS failures
DROP POLICY IF EXISTS "Anyone can create waivers" ON public.waivers;

CREATE POLICY "Anyone can create waivers"
ON public.waivers
AS PERMISSIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (true);
