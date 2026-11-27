DROP POLICY IF EXISTS "Anyone can create gift pages" ON public.gift_pages;
CREATE POLICY "Users can create their own gift pages" ON public.gift_pages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anon can upload gift photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can delete gift photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can list gift photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can update gift photos" ON storage.objects;
CREATE POLICY "Users upload own gift photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gift-photos' AND owner = auth.uid());
CREATE POLICY "Users list own gift photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'gift-photos' AND owner = auth.uid());
CREATE POLICY "Users update own gift photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'gift-photos' AND owner = auth.uid()) WITH CHECK (bucket_id = 'gift-photos' AND owner = auth.uid());
CREATE POLICY "Users delete own gift photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gift-photos' AND owner = auth.uid());