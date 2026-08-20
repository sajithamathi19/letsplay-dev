-- Add socks_count column to track the number of socks given during check-in
ALTER TABLE public.waivers 
ADD COLUMN socks_count integer DEFAULT NULL;