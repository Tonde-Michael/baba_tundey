
DROP POLICY IF EXISTS "product images readable" ON storage.objects;
CREATE POLICY "product images readable" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product images upload" ON storage.objects;
CREATE POLICY "product images upload" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND owner = auth.uid());

DROP POLICY IF EXISTS "product images update own" ON storage.objects;
CREATE POLICY "product images update own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND (owner = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role])))
  WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product images delete own" ON storage.objects;
CREATE POLICY "product images delete own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND (owner = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'ceo'::app_role])));
