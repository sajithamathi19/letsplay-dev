CREATE OR REPLACE FUNCTION public.check_waiver_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM public.waivers
  WHERE mobile_number = NEW.mobile_number
    AND created_at > (now() - interval '1 hour');

  IF recent_count >= 10 THEN
    RAISE EXCEPTION 'Rate limit exceeded: too many waiver submissions from this mobile number';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER waiver_rate_limit_check
  BEFORE INSERT ON public.waivers
  FOR EACH ROW
  EXECUTE FUNCTION public.check_waiver_rate_limit();