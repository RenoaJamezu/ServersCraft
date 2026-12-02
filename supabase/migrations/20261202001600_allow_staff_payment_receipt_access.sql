
BEGIN;

DROP POLICY IF EXISTS "Players and owners view payment receipts"
ON storage.objects;

CREATE POLICY "Players, owners, and payment viewers view receipts"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'payment-receipts'
  AND array_length(storage.foldername(name), 1) = 2
  AND EXISTS (
    SELECT 1
    FROM public.players AS p
    WHERE p.server_id::text = (storage.foldername(name))[1]
      AND p.id::text = (storage.foldername(name))[2]
      AND (
        p.user_id = (SELECT auth.uid())
        OR public.has_server_permission(
          p.server_id,
          'payments.view'
        )
      )
  )
);

COMMIT;
