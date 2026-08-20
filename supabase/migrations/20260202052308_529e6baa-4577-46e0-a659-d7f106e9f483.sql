-- Create trampoline employees table
CREATE TABLE public.trampoline_employees (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    designation TEXT,
    employment_type TEXT DEFAULT 'full_time',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create trampoline schedules table
CREATE TABLE public.trampoline_schedules (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.trampoline_employees(id) ON DELETE CASCADE,
    week_start_date DATE NOT NULL,
    day_of_week INTEGER NOT NULL,
    scheduled_start TIME WITHOUT TIME ZONE,
    scheduled_end TIME WITHOUT TIME ZONE,
    is_day_off BOOLEAN NOT NULL DEFAULT false,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create trampoline attendance table
CREATE TABLE public.trampoline_attendance (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.trampoline_employees(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    time_in TIMESTAMP WITH TIME ZONE,
    time_out TIMESTAMP WITH TIME ZONE,
    scheduled_start TIME WITHOUT TIME ZONE,
    scheduled_end TIME WITHOUT TIME ZONE,
    is_late BOOLEAN NOT NULL DEFAULT false,
    late_minutes INTEGER DEFAULT 0,
    late_reason TEXT,
    extra_hours_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create trampoline monthly late summary table
CREATE TABLE public.trampoline_monthly_late_summary (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES public.trampoline_employees(id) ON DELETE CASCADE,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    late_count INTEGER NOT NULL DEFAULT 0,
    total_late_minutes INTEGER NOT NULL DEFAULT 0,
    total_extra_minutes INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(employee_id, year, month)
);

-- Enable RLS on all tables
ALTER TABLE public.trampoline_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trampoline_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trampoline_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trampoline_monthly_late_summary ENABLE ROW LEVEL SECURITY;

-- Create function to check if user is trampoline admin
CREATE OR REPLACE FUNCTION public.is_trampoline_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = _user_id
          AND (role = 'store_manager' OR role = 'super_admin')
    )
$$;

-- RLS policies for trampoline_employees
CREATE POLICY "Trampoline admins can view employees" ON public.trampoline_employees FOR SELECT USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can insert employees" ON public.trampoline_employees FOR INSERT WITH CHECK (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can update employees" ON public.trampoline_employees FOR UPDATE USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Super admins can delete trampoline employees" ON public.trampoline_employees FOR DELETE USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- RLS policies for trampoline_schedules
CREATE POLICY "Trampoline admins can view schedules" ON public.trampoline_schedules FOR SELECT USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can insert schedules" ON public.trampoline_schedules FOR INSERT WITH CHECK (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can update schedules" ON public.trampoline_schedules FOR UPDATE USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can delete schedules" ON public.trampoline_schedules FOR DELETE USING (is_trampoline_admin(auth.uid()));

-- RLS policies for trampoline_attendance
CREATE POLICY "Trampoline admins can view attendance" ON public.trampoline_attendance FOR SELECT USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can insert attendance" ON public.trampoline_attendance FOR INSERT WITH CHECK (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can update attendance" ON public.trampoline_attendance FOR UPDATE USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can delete attendance" ON public.trampoline_attendance FOR DELETE USING (is_trampoline_admin(auth.uid()));

-- RLS policies for trampoline_monthly_late_summary
CREATE POLICY "Trampoline admins can view late summary" ON public.trampoline_monthly_late_summary FOR SELECT USING (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can insert late summary" ON public.trampoline_monthly_late_summary FOR INSERT WITH CHECK (is_trampoline_admin(auth.uid()));
CREATE POLICY "Trampoline admins can update late summary" ON public.trampoline_monthly_late_summary FOR UPDATE USING (is_trampoline_admin(auth.uid()));

-- Revert VR tables back to VR-only access (drop the is_any_admin policies)
DROP POLICY IF EXISTS "Any admin can view employees" ON public.vr_employees;
DROP POLICY IF EXISTS "Any admin can insert employees" ON public.vr_employees;
DROP POLICY IF EXISTS "Any admin can update employees" ON public.vr_employees;
DROP POLICY IF EXISTS "Any admin can view schedules" ON public.vr_schedules;
DROP POLICY IF EXISTS "Any admin can insert schedules" ON public.vr_schedules;
DROP POLICY IF EXISTS "Any admin can update schedules" ON public.vr_schedules;
DROP POLICY IF EXISTS "Any admin can delete schedules" ON public.vr_schedules;
DROP POLICY IF EXISTS "Any admin can view attendance" ON public.vr_attendance;
DROP POLICY IF EXISTS "Any admin can insert attendance" ON public.vr_attendance;
DROP POLICY IF EXISTS "Any admin can update attendance" ON public.vr_attendance;
DROP POLICY IF EXISTS "Any admin can delete attendance" ON public.vr_attendance;
DROP POLICY IF EXISTS "Any admin can view late summary" ON public.vr_monthly_late_summary;
DROP POLICY IF EXISTS "Any admin can insert late summary" ON public.vr_monthly_late_summary;
DROP POLICY IF EXISTS "Any admin can update late summary" ON public.vr_monthly_late_summary;

-- Recreate VR-only policies
CREATE POLICY "VR admins can view employees" ON public.vr_employees FOR SELECT USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can insert employees" ON public.vr_employees FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can update employees" ON public.vr_employees FOR UPDATE USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can view schedules" ON public.vr_schedules FOR SELECT USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can insert schedules" ON public.vr_schedules FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can update schedules" ON public.vr_schedules FOR UPDATE USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can delete schedules" ON public.vr_schedules FOR DELETE USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can view attendance" ON public.vr_attendance FOR SELECT USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can insert attendance" ON public.vr_attendance FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can update attendance" ON public.vr_attendance FOR UPDATE USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can delete attendance" ON public.vr_attendance FOR DELETE USING (is_vr_admin(auth.uid()));

CREATE POLICY "VR admins can view late summary" ON public.vr_monthly_late_summary FOR SELECT USING (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can insert late summary" ON public.vr_monthly_late_summary FOR INSERT WITH CHECK (is_vr_admin(auth.uid()));
CREATE POLICY "VR admins can update late summary" ON public.vr_monthly_late_summary FOR UPDATE USING (is_vr_admin(auth.uid()));