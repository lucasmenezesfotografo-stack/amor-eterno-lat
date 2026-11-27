DROP POLICY IF EXISTS "Public can view subscription status" ON public.gift_page_subscriptions;
REVOKE SELECT ON public.gift_page_subscriptions FROM anon, authenticated;
GRANT ALL ON public.gift_page_subscriptions TO service_role;