
-- Allow staff with the appropriate permissions to view and review
-- server join requests. Applicants retain access to their own requests.

-- 1. Allow staff with join_requests.view to read requests.
DROP POLICY IF EXISTS join_requests_select_own_or_owner
ON public.server_join_requests;

CREATE POLICY join_requests_select_own_owner_or_staff
ON public.server_join_requests
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.is_server_owner(server_id)
  OR public.has_server_permission(server_id, 'join_requests.view')
);


-- 2. Allow staff with join_requests.view to list requests.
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
  created_at timestamptz,
  rejection_reason text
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

  IF NOT public.is_server_owner(p_server_id)
    AND NOT public.has_server_permission(
      p_server_id,
      'join_requests.view'
    )
  THEN
    RAISE EXCEPTION 'You do not have permission to view join requests';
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
    r.created_at,
    r.rejection_reason
  FROM public.server_join_requests AS r
  JOIN public.profiles AS p
    ON p.id = r.user_id
  WHERE r.server_id = p_server_id
  ORDER BY r.created_at DESC;
END;
$function$;


-- 3. Allow the owner or staff with join_requests.approve to approve.
-- Keep the row lock and existing membership/player preservation logic.
CREATE OR REPLACE FUNCTION public.approve_server_join_request(
  p_request_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor_id uuid := auth.uid();
  v_request public.server_join_requests%ROWTYPE;
  v_membership public.server_memberships%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_player_id uuid;
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_request
  FROM public.server_join_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  IF NOT public.is_server_owner(v_request.server_id)
    AND NOT public.has_server_permission(
      v_request.server_id,
      'join_requests.approve'
    )
  THEN
    RAISE EXCEPTION 'You do not have permission to approve applications';
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Application is no longer pending';
  END IF;

  SELECT *
  INTO v_membership
  FROM public.server_memberships
  WHERE server_id = v_request.server_id
    AND user_id = v_request.user_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_membership.membership_kind <> 'player' THEN
      RAISE EXCEPTION 'This account already has a non-player server role';
    END IF;

    IF v_membership.access_status = 'banned' THEN
      RAISE EXCEPTION 'Banned accounts cannot be approved';
    END IF;

    UPDATE public.server_memberships
    SET
      access_status = 'active',
      minecraft_username = v_request.minecraft_username,
      discord_username = v_request.discord_username,
      joined_at = COALESCE(joined_at, now()),
      left_at = NULL
    WHERE id = v_membership.id;
  ELSE
    INSERT INTO public.server_memberships (
      server_id,
      user_id,
      minecraft_username,
      discord_username,
      membership_kind,
      access_status,
      joined_at
    )
    VALUES (
      v_request.server_id,
      v_request.user_id,
      v_request.minecraft_username,
      v_request.discord_username,
      'player',
      'active',
      now()
    );
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE server_id = v_request.server_id
    AND lower(minecraft_username) = lower(v_request.minecraft_username)
  FOR UPDATE;

  IF FOUND THEN
    IF v_player.user_id IS NOT NULL
      AND v_player.user_id <> v_request.user_id
    THEN
      RAISE EXCEPTION 'Minecraft username is already linked to another account';
    END IF;

    IF v_player.status = 'banned' THEN
      RAISE EXCEPTION 'This Minecraft player is banned';
    END IF;

    SELECT id
    INTO v_player_id
    FROM public.players
    WHERE server_id = v_request.server_id
      AND user_id = v_request.user_id
      AND id <> v_player.id;

    IF FOUND THEN
      RAISE EXCEPTION 'This account already has another player record';
    END IF;

    -- Preserve existing payment and game-access state.
    UPDATE public.players
    SET
      user_id = v_request.user_id,
      discord_username = v_request.discord_username,
      status = 'active'
    WHERE id = v_player.id
    RETURNING id INTO v_player_id;
  ELSE
    INSERT INTO public.players (
      server_id,
      user_id,
      minecraft_username,
      discord_username,
      status,
      payment_status,
      game_access_status
    )
    VALUES (
      v_request.server_id,
      v_request.user_id,
      v_request.minecraft_username,
      v_request.discord_username,
      'active',
      'unpaid',
      'blocked'
    )
    RETURNING id INTO v_player_id;
  END IF;

  UPDATE public.server_join_requests
  SET
    status = 'approved',
    reviewed_by = v_actor_id,
    reviewed_at = now(),
    player_id = v_player_id
  WHERE id = v_request.id;

  RETURN v_player_id;
END;
$function$;


-- 4. Allow the owner or staff with join_requests.reject to reject.
-- Keep the row lock, pending-state check, and reason validation.
CREATE OR REPLACE FUNCTION public.reject_server_join_request(
  p_request_id uuid,
  p_rejection_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor_id uuid := auth.uid();
  v_request public.server_join_requests%ROWTYPE;
  v_reason text := btrim(p_rejection_reason);
BEGIN
  IF v_actor_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_reason IS NULL OR v_reason = '' THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  IF char_length(v_reason) > 500 THEN
    RAISE EXCEPTION 'Rejection reason must not exceed 500 characters';
  END IF;

  SELECT *
  INTO v_request
  FROM public.server_join_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;

  IF NOT public.is_server_owner(v_request.server_id)
    AND NOT public.has_server_permission(
      v_request.server_id,
      'join_requests.reject'
    )
  THEN
    RAISE EXCEPTION 'You do not have permission to reject applications';
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Application is no longer pending';
  END IF;

  UPDATE public.server_join_requests
  SET
    status = 'rejected',
    rejection_reason = v_reason,
    reviewed_by = v_actor_id,
    reviewed_at = now()
  WHERE id = v_request.id;
END;
$function$;
