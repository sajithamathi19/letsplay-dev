
-- Add store_type to waivers so we can differentiate trampoline vs VR check-ins
ALTER TABLE public.waivers ADD COLUMN store_type text DEFAULT 'trampoline';
