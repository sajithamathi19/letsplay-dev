-- Add socks column to waivers table
ALTER TABLE public.waivers 
ADD COLUMN socks text DEFAULT NULL;

-- Add a comment for clarity
COMMENT ON COLUMN public.waivers.socks IS 'Socks status: with_socks or without_socks';