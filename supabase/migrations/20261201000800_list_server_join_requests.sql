
BEGIN;

CREATE OR REPLACE FUNCTION public.list_server_join_requests(
  p_server_id uuid
)
RETURNS TABLE (
  request_id uuid,
  applicant_username text,
  minecraft_username text,
  discord_username text,
  message text,
  status text,
  player_id uuid,
  reviewed_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_server_id IS NULL THEN
    RAISE EXCEPTION 'Server ID is required';
  END IF;

  IF NOT public.is_server_owner(p_server_id) THEN
    RAISE EXCEPTION 'Only the server owner can view join requests';
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    p.username,
    r.minecraft_username,
    r.discord_username,
    r.message,
    r.status,
    r.player_id,
    r.reviewed_at,
    r.created_at
  FROM public.server_join_requests AS r
  JOIN public.profiles AS p
    ON p.id = r.user_id
  WHERE r.server_id = p_server_id
  ORDER BY r.created_at DESC;
END;
$function$;

REVOKE ALL ON FUNCTION public.list_server_join_requests(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.list_server_join_requests(uuid)
  TO authenticated;

COMMIT;
