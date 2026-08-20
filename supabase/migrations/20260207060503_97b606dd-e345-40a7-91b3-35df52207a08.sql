
-- Create summer class enquiries table
CREATE TABLE public.summer_class_enquiries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_name TEXT NOT NULL,
  mobile_number TEXT NOT NULL,
  email TEXT NOT NULL,
  enquiry_for TEXT NOT NULL DEFAULT 'my_kids', -- 'my_kids' or 'someone_else'
  participant_names TEXT[] NOT NULL DEFAULT '{}',
  participant_ages INTEGER[] NOT NULL DEFAULT '{}',
  preferred_days TEXT[] NOT NULL DEFAULT '{}', -- ['Mon','Tue',...]
  preferred_time TEXT NOT NULL, -- 'morning', 'afternoon', 'evening'
  number_of_participants INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.summer_class_enquiries ENABLE ROW LEVEL SECURITY;

-- Anyone can submit an enquiry (public form)
CREATE POLICY "Anyone can submit enquiry"
  ON public.summer_class_enquiries
  FOR INSERT
  WITH CHECK (true);

-- Only admins can view enquiries
CREATE POLICY "Admins can view enquiries"
  ON public.summer_class_enquiries
  FOR SELECT
  USING (is_admin(auth.uid()));

-- Super admins can delete enquiries
CREATE POLICY "Super admins can delete enquiries"
  ON public.summer_class_enquiries
  FOR DELETE
  USING (has_admin_role(auth.uid(), 'super_admin'::admin_role));
