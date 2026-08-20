-- Add new admin role for VR Gaming (must be in separate transaction)
ALTER TYPE public.admin_role ADD VALUE IF NOT EXISTS 'vr_store_manager';