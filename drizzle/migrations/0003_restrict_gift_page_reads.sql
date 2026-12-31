DROP POLICY "Anyone can view gift pages" ON public.gift_pages;

CREATE POLICY "Visitors can view active gift pages"
ON public.gift_pages
FOR SELECT
TO anon
USING (is_active = true);

CREATE POLICY "Users can view active or own gift pages"
ON public.gift_pages
FOR SELECT
TO authenticated
USING (is_active = true OR user_id = (SELECT auth.uid()));