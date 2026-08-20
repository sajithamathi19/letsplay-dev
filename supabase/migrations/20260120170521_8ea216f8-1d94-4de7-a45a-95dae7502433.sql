-- Create enum for admin roles
CREATE TYPE public.admin_role AS ENUM ('store_manager', 'super_admin');

-- Create enum for waiver status
CREATE TYPE public.waiver_status AS ENUM ('pending', 'checked_in', 'checked_out');

-- Create admin_roles table (separate from profiles per security guidelines)
CREATE TABLE public.admin_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    role admin_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create waivers table
CREATE TABLE public.waivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    waiver_code TEXT NOT NULL UNIQUE,
    guardian_name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    parent_email TEXT NOT NULL,
    accompanied_by TEXT NOT NULL DEFAULT 'Parent',
    participants JSONB NOT NULL DEFAULT '[]'::jsonb,
    duration INTEGER NOT NULL DEFAULT 30,
    wrist_color TEXT NOT NULL DEFAULT 'Orange',
    signature TEXT NOT NULL,
    status waiver_status NOT NULL DEFAULT 'pending',
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_out_time TIMESTAMP WITH TIME ZONE,
    terms_accepted BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waivers ENABLE ROW LEVEL SECURITY;

-- Security definer function to check admin role (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_admin_role(_user_id UUID, _role admin_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = _user_id
          AND role = _role
    )
$$;

-- Security definer function to check if user is any admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.admin_roles
        WHERE user_id = _user_id
    )
$$;

-- RLS policies for admin_roles
-- Only super_admins can manage admin roles
CREATE POLICY "Super admins can view all admin roles"
ON public.admin_roles
FOR SELECT
TO authenticated
USING (public.has_admin_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can insert admin roles"
ON public.admin_roles
FOR INSERT
TO authenticated
WITH CHECK (public.has_admin_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can update admin roles"
ON public.admin_roles
FOR UPDATE
TO authenticated
USING (public.has_admin_role(auth.uid(), 'super_admin'));

CREATE POLICY "Super admins can delete admin roles"
ON public.admin_roles
FOR DELETE
TO authenticated
USING (public.has_admin_role(auth.uid(), 'super_admin'));

-- RLS policies for waivers
-- Admins can view all waivers
CREATE POLICY "Admins can view all waivers"
ON public.waivers
FOR SELECT
TO authenticated
USING (public.is_admin(auth.uid()));

-- Any authenticated user can create waivers (customers submit waivers)
CREATE POLICY "Anyone can create waivers"
ON public.waivers
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Admins can update waivers (check-in/out)
CREATE POLICY "Admins can update waivers"
ON public.waivers
FOR UPDATE
TO authenticated
USING (public.is_admin(auth.uid()));

-- Only super_admins can delete waivers
CREATE POLICY "Super admins can delete waivers"
ON public.waivers
FOR DELETE
TO authenticated
USING (public.has_admin_role(auth.uid(), 'super_admin'));

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_admin_roles_updated_at
BEFORE UPDATE ON public.admin_roles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_waivers_updated_at
BEFORE UPDATE ON public.waivers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();