
-- Create recharge offers table for tracking "1 Hour 999 Recharge - 3 Visits" offer
CREATE TABLE public.recharge_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  card_number TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  guardian_name TEXT NOT NULL,
  total_visits INTEGER NOT NULL DEFAULT 3,
  used_visits INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.recharge_offers ENABLE ROW LEVEL SECURITY;

-- Admins can view all recharge offers
CREATE POLICY "Admins can view recharge offers"
ON public.recharge_offers
FOR SELECT
USING (is_admin(auth.uid()));

-- Admins can create recharge offers
CREATE POLICY "Admins can create recharge offers"
ON public.recharge_offers
FOR INSERT
WITH CHECK (is_admin(auth.uid()));

-- Admins can update recharge offers
CREATE POLICY "Admins can update recharge offers"
ON public.recharge_offers
FOR UPDATE
USING (is_admin(auth.uid()));

-- Super admins can delete recharge offers
CREATE POLICY "Super admins can delete recharge offers"
ON public.recharge_offers
FOR DELETE
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- Create index on card_number for fast lookups
CREATE INDEX idx_recharge_offers_card_number ON public.recharge_offers(card_number);
CREATE INDEX idx_recharge_offers_mobile_number ON public.recharge_offers(mobile_number);

-- Create trigger for updated_at
CREATE TRIGGER update_recharge_offers_updated_at
BEFORE UPDATE ON public.recharge_offers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
