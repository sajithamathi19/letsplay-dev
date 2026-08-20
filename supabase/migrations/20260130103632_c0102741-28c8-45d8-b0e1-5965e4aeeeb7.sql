-- Add sock_sizes column to waivers table to store size breakdown
-- Format: JSON object like {"XS": 1, "S": 2, "M": 1, "L": 0, "XL": 0, "XXL": 0}
ALTER TABLE public.waivers 
ADD COLUMN sock_sizes jsonb DEFAULT NULL;

-- Add a comment for clarity
COMMENT ON COLUMN public.waivers.sock_sizes IS 'JSON object storing quantity per sock size: {"XS": 0, "S": 1, "M": 2, "L": 1, "XL": 0, "XXL": 0}';

-- Add size column to stock_movements to track which size was deducted
ALTER TABLE public.stock_movements 
ADD COLUMN sock_size text DEFAULT NULL;

COMMENT ON COLUMN public.stock_movements.sock_size IS 'Sock size for auto-deduct movements: XS, S, M, L, XL, XXL';