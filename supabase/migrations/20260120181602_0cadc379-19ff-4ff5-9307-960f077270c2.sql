-- First, drop ALL existing INSERT policies on waivers to clean slate
DROP POLICY IF EXISTS "Anyone can create waivers" ON public.waivers;
DROP POLICY IF EXISTS "Public can create waivers" ON public.waivers;
DROP POLICY IF EXISTS "Allow public waiver creation" ON public.waivers;

-- Create a PERMISSIVE (not restrictive) policy for inserts
-- The key is using TO public which includes both anon and authenticated
CREATE POLICY "Anyone can create waivers"
ON public.waivers
FOR INSERT
TO public
WITH CHECK (true);