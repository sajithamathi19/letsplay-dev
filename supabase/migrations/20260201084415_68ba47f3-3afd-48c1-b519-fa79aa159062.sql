-- Create a new function that checks if user is any admin (store_manager, super_admin, or vr_store_manager)
CREATE OR REPLACE FUNCTION public.is_any_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = _user_id
          AND (role = 'store_manager' OR role = 'vr_store_manager' OR role = 'super_admin')
    )
$$;

-- Update vr_employees policies to allow store_manager access
DROP POLICY IF EXISTS "VR admins can view employees" ON public.vr_employees;
CREATE POLICY "Any admin can view employees" ON public.vr_employees
  FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can insert employees" ON public.vr_employees;
CREATE POLICY "Any admin can insert employees" ON public.vr_employees
  FOR INSERT WITH CHECK (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can update employees" ON public.vr_employees;
CREATE POLICY "Any admin can update employees" ON public.vr_employees
  FOR UPDATE USING (is_any_admin(auth.uid()));

-- Update vr_schedules policies
DROP POLICY IF EXISTS "VR admins can view schedules" ON public.vr_schedules;
CREATE POLICY "Any admin can view schedules" ON public.vr_schedules
  FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can insert schedules" ON public.vr_schedules;
CREATE POLICY "Any admin can insert schedules" ON public.vr_schedules
  FOR INSERT WITH CHECK (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can update schedules" ON public.vr_schedules;
CREATE POLICY "Any admin can update schedules" ON public.vr_schedules
  FOR UPDATE USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can delete schedules" ON public.vr_schedules;
CREATE POLICY "Any admin can delete schedules" ON public.vr_schedules
  FOR DELETE USING (is_any_admin(auth.uid()));

-- Update vr_attendance policies
DROP POLICY IF EXISTS "VR admins can view attendance" ON public.vr_attendance;
CREATE POLICY "Any admin can view attendance" ON public.vr_attendance
  FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can insert attendance" ON public.vr_attendance;
CREATE POLICY "Any admin can insert attendance" ON public.vr_attendance
  FOR INSERT WITH CHECK (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can update attendance" ON public.vr_attendance;
CREATE POLICY "Any admin can update attendance" ON public.vr_attendance
  FOR UPDATE USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can delete attendance" ON public.vr_attendance;
CREATE POLICY "Any admin can delete attendance" ON public.vr_attendance
  FOR DELETE USING (is_any_admin(auth.uid()));

-- Update vr_monthly_late_summary policies
DROP POLICY IF EXISTS "VR admins can view late summary" ON public.vr_monthly_late_summary;
CREATE POLICY "Any admin can view late summary" ON public.vr_monthly_late_summary
  FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can insert late summary" ON public.vr_monthly_late_summary;
CREATE POLICY "Any admin can insert late summary" ON public.vr_monthly_late_summary
  FOR INSERT WITH CHECK (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "VR admins can update late summary" ON public.vr_monthly_late_summary;
CREATE POLICY "Any admin can update late summary" ON public.vr_monthly_late_summary
  FOR UPDATE USING (is_any_admin(auth.uid()));