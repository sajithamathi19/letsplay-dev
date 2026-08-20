-- Add missing DELETE policy for trampoline_monthly_late_summary (consistent with other tables)
CREATE POLICY "Super admins can delete trampoline late summary"
ON public.trampoline_monthly_late_summary
FOR DELETE
TO authenticated
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));

-- Add missing DELETE policy for vr_monthly_late_summary (same gap)
CREATE POLICY "Super admins can delete vr late summary"
ON public.vr_monthly_late_summary
FOR DELETE
TO authenticated
USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));