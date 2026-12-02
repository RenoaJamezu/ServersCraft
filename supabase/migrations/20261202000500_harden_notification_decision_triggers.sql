
-- Only notify when a pending join request receives its first decision.
DROP TRIGGER IF EXISTS server_join_request_notification_update
ON public.server_join_requests;

CREATE TRIGGER server_join_request_notification_update
AFTER UPDATE OF status ON public.server_join_requests
FOR EACH ROW
WHEN (
  OLD.status = 'pending'
  AND NEW.status IN ('approved', 'rejected')
)
EXECUTE FUNCTION public.handle_join_request_notification();


-- Only notify when a pending payment receives its first decision.
DROP TRIGGER IF EXISTS server_payment_notification_update
ON public.server_payments;

CREATE TRIGGER server_payment_notification_update
AFTER UPDATE OF status ON public.server_payments
FOR EACH ROW
WHEN (
  OLD.status = 'pending'
  AND NEW.status IN ('approved', 'rejected')
)
EXECUTE FUNCTION public.handle_server_payment_notification();
