
BEGIN;

CREATE OR REPLACE FUNCTION public.approve_server_join_request(
  p_request_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid := auth.uid();
  v_request public.server_join_requests%ROWTYPE;
  v_membership public.server_memberships%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_player_id uuid;
BEGIN
  IF v_owner_id IS NULL THEN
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

  IF NOT public.is_server_owner(v_request.server_id) THEN
    RAISE EXCEPTION 'Only the server owner can approve applications';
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
    reviewed_by = v_owner_id,
    reviewed_at = now(),
    player_id = v_player_id
  WHERE id = v_request.id;

  RETURN v_player_id;
END;
$function$;

COMMIT;
