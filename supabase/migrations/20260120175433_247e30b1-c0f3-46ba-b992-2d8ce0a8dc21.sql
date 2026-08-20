-- Drop the restrictive INSERT policy
DROP POLICY IF EXISTS "Anyone can create waivers" ON public.waivers;

-- Create a permissive INSERT policy that allows anyone to create waivers
CREATE POLICY "Anyone can create waivers"
ON public.waivers
FOR INSERT
TO anon, authenticated
WITH CHECK (true);