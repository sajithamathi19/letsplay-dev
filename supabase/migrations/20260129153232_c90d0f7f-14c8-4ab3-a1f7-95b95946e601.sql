-- Stock items master table
CREATE TABLE public.stock_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  current_quantity INTEGER NOT NULL DEFAULT 0,
  is_auto_deduct BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stock movements log table
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id UUID REFERENCES public.stock_items(id) ON DELETE CASCADE NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('add', 'deduct', 'adjustment')),
  quantity INTEGER NOT NULL,
  reason TEXT,
  usage_date DATE,
  waiver_code TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- RLS policies for stock_items
CREATE POLICY "Admins can view stock items"
ON public.stock_items FOR SELECT
USING (is_admin(auth.uid()));

CREATE POLICY "Admins can insert stock items"
ON public.stock_items FOR INSERT
WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update stock items"
ON public.stock_items FOR UPDATE
USING (is_admin(auth.uid()));

CREATE POLICY "Super admins can delete stock items"
ON public.stock_items FOR DELETE
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS policies for stock_movements
CREATE POLICY "Admins can view stock movements"
ON public.stock_movements FOR SELECT
USING (is_admin(auth.uid()));

CREATE POLICY "Admins can insert stock movements"
ON public.stock_movements FOR INSERT
WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update stock movements"
ON public.stock_movements FOR UPDATE
USING (is_admin(auth.uid()));

CREATE POLICY "Super admins can delete stock movements"
ON public.stock_movements FOR DELETE
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- Trigger to update stock_items.updated_at
CREATE TRIGGER update_stock_items_updated_at
BEFORE UPDATE ON public.stock_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default stock items
INSERT INTO public.stock_items (name, current_quantity, is_auto_deduct) VALUES
('Socks', 1000, true),
('Plastic Balls', 1000, false);