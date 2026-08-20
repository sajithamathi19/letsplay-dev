-- Create sales_uploads table to track uploaded files
CREATE TABLE public.sales_uploads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_type TEXT NOT NULL CHECK (store_type IN ('trampoline', 'vr')),
  upload_date DATE NOT NULL,
  file_name TEXT NOT NULL,
  uploaded_by UUID REFERENCES auth.users(id),
  total_records INTEGER NOT NULL DEFAULT 0,
  total_gross_sales DECIMAL(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create sales_transactions table to store parsed bill data
CREATE TABLE public.sales_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  upload_id UUID NOT NULL REFERENCES public.sales_uploads(id) ON DELETE CASCADE,
  store_type TEXT NOT NULL CHECK (store_type IN ('trampoline', 'vr')),
  transaction_date TIMESTAMP WITH TIME ZONE NOT NULL,
  transaction_id TEXT NOT NULL,
  line_id TEXT,
  card_number TEXT NOT NULL,
  product_name TEXT NOT NULL,
  major_group TEXT,
  gross_sales DECIMAL(12,2) NOT NULL,
  tax_amount DECIMAL(12,2) DEFAULT 0,
  net_amount DECIMAL(12,2) DEFAULT 0,
  user_name TEXT,
  pos_station TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add card_number column to waivers table for matching
ALTER TABLE public.waivers ADD COLUMN card_number TEXT;

-- Create index for faster lookups
CREATE INDEX idx_sales_transactions_card_number ON public.sales_transactions(card_number);
CREATE INDEX idx_sales_transactions_date ON public.sales_transactions(transaction_date);
CREATE INDEX idx_sales_uploads_date ON public.sales_uploads(upload_date);
CREATE INDEX idx_waivers_card_number ON public.waivers(card_number);

-- Enable RLS on new tables
ALTER TABLE public.sales_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for sales_uploads
CREATE POLICY "Any admin can view sales uploads"
ON public.sales_uploads
FOR SELECT
USING (is_any_admin(auth.uid()));

CREATE POLICY "Any admin can insert sales uploads"
ON public.sales_uploads
FOR INSERT
WITH CHECK (is_any_admin(auth.uid()));

CREATE POLICY "Super admins can delete sales uploads"
ON public.sales_uploads
FOR DELETE
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS policies for sales_transactions
CREATE POLICY "Any admin can view sales transactions"
ON public.sales_transactions
FOR SELECT
USING (is_any_admin(auth.uid()));

CREATE POLICY "Any admin can insert sales transactions"
ON public.sales_transactions
FOR INSERT
WITH CHECK (is_any_admin(auth.uid()));

CREATE POLICY "Super admins can delete sales transactions"
ON public.sales_transactions
FOR DELETE
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));