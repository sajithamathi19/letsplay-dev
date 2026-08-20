-- Create VR stock items table (separate from trampoline stock)
CREATE TABLE public.vr_stock_items (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    current_quantity INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create VR stock movements table
CREATE TABLE public.vr_stock_movements (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    stock_item_id UUID NOT NULL REFERENCES public.vr_stock_items(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    reason TEXT,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employees table
CREATE TABLE public.vr_employees (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create weekly schedules table (store manager sets schedule per week)
CREATE TABLE public.vr_schedules (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.vr_employees(id) ON DELETE CASCADE,
    week_start_date DATE NOT NULL,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    scheduled_start TIME,
    scheduled_end TIME,
    is_day_off BOOLEAN NOT NULL DEFAULT false,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(employee_id, week_start_date, day_of_week)
);

-- Create attendance table
CREATE TABLE public.vr_attendance (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.vr_employees(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    time_in TIMESTAMP WITH TIME ZONE,
    time_out TIMESTAMP WITH TIME ZONE,
    scheduled_start TIME,
    scheduled_end TIME,
    is_late BOOLEAN NOT NULL DEFAULT false,
    late_reason TEXT,
    late_minutes INTEGER DEFAULT 0,
    extra_hours_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(employee_id, date)
);

-- Create monthly late summary table
CREATE TABLE public.vr_monthly_late_summary (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.vr_employees(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    late_count INTEGER NOT NULL DEFAULT 0,
    total_late_minutes INTEGER NOT NULL DEFAULT 0,
    total_extra_minutes INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(employee_id, year, month)
);

-- Enable RLS on all tables
ALTER TABLE public.vr_stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vr_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vr_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vr_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vr_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vr_monthly_late_summary ENABLE ROW LEVEL SECURITY;

-- Helper function to check VR admin role
CREATE OR REPLACE FUNCTION public.is_vr_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = _user_id
          AND (role = 'vr_store_manager' OR role = 'super_admin')
    )
$$;

-- RLS Policies for vr_stock_items
CREATE POLICY "VR admins can view stock items" ON public.vr_stock_items
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert stock items" ON public.vr_stock_items
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update stock items" ON public.vr_stock_items
FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "Super admins can delete vr stock items" ON public.vr_stock_items
FOR DELETE USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS Policies for vr_stock_movements
CREATE POLICY "VR admins can view stock movements" ON public.vr_stock_movements
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert stock movements" ON public.vr_stock_movements
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update stock movements" ON public.vr_stock_movements
FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "Super admins can delete vr stock movements" ON public.vr_stock_movements
FOR DELETE USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS Policies for vr_employees
CREATE POLICY "VR admins can view employees" ON public.vr_employees
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert employees" ON public.vr_employees
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update employees" ON public.vr_employees
FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "Super admins can delete employees" ON public.vr_employees
FOR DELETE USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS Policies for vr_schedules
CREATE POLICY "VR admins can view schedules" ON public.vr_schedules
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert schedules" ON public.vr_schedules
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update schedules" ON public.vr_schedules
FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can delete schedules" ON public.vr_schedules
FOR DELETE USING (is_vr_admin(auth.uid()));

-- RLS Policies for vr_attendance
CREATE POLICY "VR admins can view attendance" ON public.vr_attendance
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert attendance" ON public.vr_attendance
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update attendance" ON public.vr_attendance
FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can delete attendance" ON public.vr_attendance
FOR DELETE USING (is_vr_admin(auth.uid()));

-- RLS Policies for vr_monthly_late_summary
CREATE POLICY "VR admins can view late summary" ON public.vr_monthly_late_summary
FOR SELECT USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can insert late summary" ON public.vr_monthly_late_summary
FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can update late summary" ON public.vr_monthly_late_summary
FOR UPDATE USING (is_vr_admin(auth.uid()));

-- Add updated_at triggers
CREATE TRIGGER update_vr_stock_items_updated_at
BEFORE UPDATE ON public.vr_stock_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vr_employees_updated_at
BEFORE UPDATE ON public.vr_employees
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vr_schedules_updated_at
BEFORE UPDATE ON public.vr_schedules
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vr_attendance_updated_at
BEFORE UPDATE ON public.vr_attendance
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();