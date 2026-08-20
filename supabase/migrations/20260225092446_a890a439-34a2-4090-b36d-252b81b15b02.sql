CREATE OR REPLACE FUNCTION public.check_enquiry_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM public.summer_class_enquiries
  WHERE mobile_number = NEW.mobile_number
    AND created_at > (now() - interval '1 hour');

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Rate limit exceeded: too many enquiry submissions from this mobile number';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enquiry_rate_limit_check
  BEFORE INSERT ON public.summer_class_enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.check_enquiry_rate_limit();