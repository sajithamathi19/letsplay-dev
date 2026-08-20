-- Add card_type column to waivers table
ALTER TABLE public.waivers 
ADD COLUMN card_type text DEFAULT NULL;