-- Allow users to read their own admin role
CREATE POLICY "Users can view their own admin role"
ON public.admin_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);