
BEGIN;

-- Add a dedicated permission for opening Membership Administration.
INSERT INTO public.server_permission_catalog (
  permission_key,
  category,
  label,
  description,
  is_assignable_to_staff
)
VALUES (
  'membership_administration.view',
  'Membership',
  'View membership administration',
  'Access the server membership administration page.',
  true
)
ON CONFLICT (permission_key)
DO UPDATE SET
  category = EXCLUDED.category,
  label = EXCLUDED.label,
  description = EXCLUDED.description,
  is_assignable_to_staff = EXCLUDED.is_assignable_to_staff;

-- Give page access to existing roles that already have membership management permission.
INSERT INTO public.server_role_permissions (
  server_id,
  role_id,
  permission_key
)
SELECT DISTINCT
  rp.server_id,
  rp.role_id,
  'membership_administration.view'
FROM public.server_role_permissions rp
WHERE rp.permission_key = 'membership.manage'
ON CONFLICT (server_id, role_id, permission_key) DO NOTHING;


-- Grant membership administration.
CREATE OR REPLACE FUNCTION public.owner_grant_player_membership(
  p_player_id uuid,
  p_duration_type text,
  p_duration_value integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
  v_timezone text;
  v_today date;
  v_base_date date;
  v_new_paid_through date;
  v_membership_valid boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to manage memberships';
  END IF;

  IF v_player.status = 'banned' THEN
    RAISE EXCEPTION 'Cannot grant membership to a banned player';
  END IF;

  IF p_duration_type IS NULL
    OR p_duration_type NOT IN ('days', 'months', 'lifetime')
  THEN
    RAISE EXCEPTION 'Invalid membership duration type';
  END IF;

  IF p_duration_type IN ('days', 'months')
    AND (p_duration_value IS NULL OR p_duration_value <= 0)
  THEN
    RAISE EXCEPTION 'Duration must be a positive number';
  END IF;

  SELECT s.timezone
  INTO v_timezone
  FROM public.servers s
  WHERE s.id = v_player.server_id;

  v_today := (
    pg_catalog.now() AT TIME ZONE COALESCE(v_timezone, 'Asia/Manila')
  )::date;

  v_membership_valid :=
    v_player.payment_status IN ('paid', 'comped')
    AND (
      v_player.membership_is_lifetime
      OR (
        v_player.paid_through IS NOT NULL
        AND v_player.paid_through > v_today
      )
    );

  v_base_date := CASE
    WHEN v_player.paid_through > v_today THEN v_player.paid_through
    ELSE v_today
  END;

  IF p_duration_type = 'lifetime' THEN
    v_new_paid_through := NULL;
  ELSIF p_duration_type = 'days' THEN
    v_new_paid_through := v_base_date + p_duration_value;
  ELSE
    v_new_paid_through := (
      v_base_date::timestamp
      + pg_catalog.make_interval(months => p_duration_value)
    )::date;
  END IF;

  UPDATE public.players
  SET
    membership_started_at = CASE
      WHEN v_membership_valid
        THEN COALESCE(membership_started_at, v_today)
      ELSE v_today
    END,
    paid_through = v_new_paid_through,
    membership_is_lifetime = (p_duration_type = 'lifetime'),
    payment_status = 'comped'
  WHERE id = v_player.id;
END;
$function$;


-- Expire membership.
CREATE OR REPLACE FUNCTION public.owner_expire_player_membership(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
  v_timezone text;
  v_today date;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to manage memberships';
  END IF;

  SELECT s.timezone
  INTO v_timezone
  FROM public.servers s
  WHERE s.id = v_player.server_id;

  v_today := (
    pg_catalog.now() AT TIME ZONE COALESCE(v_timezone, 'Asia/Manila')
  )::date;

  UPDATE public.players
  SET
    paid_through = v_today,
    membership_is_lifetime = false,
    payment_status = 'unpaid',
    game_access_status = 'revoked'
  WHERE id = v_player.id;
END;
$function$;


-- Grant game access.
CREATE OR REPLACE FUNCTION public.grant_player_game_access(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
  v_timezone text;
  v_today date;
  v_membership_valid boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to manage game access';
  END IF;

  SELECT s.timezone
  INTO v_timezone
  FROM public.servers s
  WHERE s.id = v_player.server_id;

  v_today := (
    pg_catalog.now() AT TIME ZONE COALESCE(v_timezone, 'Asia/Manila')
  )::date;

  v_membership_valid :=
    v_player.payment_status IN ('paid', 'comped')
    AND (
      v_player.membership_is_lifetime
      OR (
        v_player.paid_through IS NOT NULL
        AND v_player.paid_through > v_today
      )
    );

  IF v_player.status <> 'active' OR NOT v_membership_valid THEN
    RAISE EXCEPTION 'Player must have an active, valid membership';
  END IF;

  UPDATE public.players
  SET game_access_status = 'granted'
  WHERE id = v_player.id;
END;
$function$;


-- Revoke game access.
CREATE OR REPLACE FUNCTION public.revoke_player_game_access(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to manage game access';
  END IF;

  UPDATE public.players
  SET game_access_status = 'revoked'
  WHERE id = v_player.id;
END;
$function$;


-- Ban player.
CREATE OR REPLACE FUNCTION public.owner_ban_player(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to ban players';
  END IF;

  IF v_player.status = 'banned' THEN
    RAISE EXCEPTION 'Player is already banned';
  END IF;

  UPDATE public.players
  SET
    status_before_ban = v_player.status,
    status = 'banned',
    game_access_status = 'revoked'
  WHERE id = v_player.id;

  IF v_player.user_id IS NOT NULL THEN
    UPDATE public.server_memberships
    SET access_status = 'banned'
    WHERE server_id = v_player.server_id
      AND user_id = v_player.user_id
      AND membership_kind = 'player'
      AND access_status = 'active';
  END IF;
END;
$function$;


-- Unban player.
CREATE OR REPLACE FUNCTION public.owner_unban_player(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_player public.players%ROWTYPE;
  v_timezone text;
  v_today date;
  v_restored_status text;
  v_membership_valid boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.has_server_permission(
    v_player.server_id,
    'membership.manage'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to unban players';
  END IF;

  IF v_player.status <> 'banned'
    OR v_player.status_before_ban IS NULL
  THEN
    RAISE EXCEPTION 'Player is not banned or previous status is missing';
  END IF;

  SELECT s.timezone
  INTO v_timezone
  FROM public.servers s
  WHERE s.id = v_player.server_id;

  v_today := (
    pg_catalog.now() AT TIME ZONE COALESCE(v_timezone, 'Asia/Manila')
  )::date;

  v_membership_valid :=
    v_player.payment_status IN ('paid', 'comped')
    AND (
      v_player.membership_is_lifetime
      OR (
        v_player.paid_through IS NOT NULL
        AND v_player.paid_through > v_today
      )
    );

  IF v_player.status_before_ban = 'inactive' THEN
    v_restored_status := 'inactive';
  ELSIF v_player.status_before_ban = 'active' AND v_membership_valid THEN
    v_restored_status := 'active';
  ELSE
    v_restored_status := 'inactive';
  END IF;

  UPDATE public.players
  SET
    status = v_restored_status,
    status_before_ban = NULL,
    game_access_status = 'revoked'
  WHERE id = v_player.id;

  IF v_player.user_id IS NOT NULL THEN
    UPDATE public.server_memberships
    SET access_status = 'active'
    WHERE server_id = v_player.server_id
      AND user_id = v_player.user_id
      AND membership_kind = 'player'
      AND access_status = 'banned';
  END IF;
END;
$function$;

COMMIT;
