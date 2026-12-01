
BEGIN;

-- =========================================================
-- 1. SERVER DISCOVERY AND MEMBERSHIP FEE
-- =========================================================

ALTER TABLE public.servers
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS monthly_fee numeric(12,2) NOT NULL DEFAULT 0;

ALTER TABLE public.servers
  ADD CONSTRAINT servers_monthly_fee_check
  CHECK (monthly_fee >= 0);

-- =========================================================
-- 2. LINK PLAYER RECORDS TO SERVERSCRAFT ACCOUNTS
-- =========================================================

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS user_id uuid
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS game_access_status text NOT NULL DEFAULT 'blocked';

ALTER TABLE public.players
  ADD CONSTRAINT players_payment_status_check
  CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'rejected'));

ALTER TABLE public.players
  ADD CONSTRAINT players_game_access_status_check
  CHECK (game_access_status IN ('blocked', 'granted', 'revoked'));

CREATE UNIQUE INDEX IF NOT EXISTS players_server_user_unique_idx
  ON public.players(server_id, user_id)
  WHERE user_id IS NOT NULL;

-- =========================================================
-- 3. SERVER JOIN REQUESTS
-- =========================================================

CREATE TABLE public.server_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  server_id uuid NOT NULL
    REFERENCES public.servers(id) ON DELETE CASCADE,

  user_id uuid NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,

  minecraft_username text NOT NULL,
  discord_username text,

  message text,

  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),

  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,

  player_id uuid,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT join_requests_minecraft_username_check
    CHECK (
      minecraft_username = btrim(minecraft_username)
      AND char_length(minecraft_username) BETWEEN 1 AND 32
    ),

  CONSTRAINT join_requests_discord_username_check
    CHECK (
      discord_username IS NULL
      OR (
        discord_username = btrim(discord_username)
        AND char_length(discord_username) <= 100
      )
    ),

  CONSTRAINT join_requests_message_check
    CHECK (message IS NULL OR char_length(message) <= 1000),

  CONSTRAINT join_requests_review_check
    CHECK (
      (status = 'pending' AND reviewed_at IS NULL)
      OR
      (status <> 'pending' AND reviewed_at IS NOT NULL)
    ),

  CONSTRAINT join_requests_player_server_fk
    FOREIGN KEY (server_id, player_id)
    REFERENCES public.players(server_id, id)
    ON DELETE SET NULL
);

CREATE UNIQUE INDEX server_join_requests_one_pending_idx
  ON public.server_join_requests(server_id, user_id)
  WHERE status = 'pending';

CREATE INDEX server_join_requests_server_status_idx
  ON public.server_join_requests(server_id, status, created_at DESC);

CREATE INDEX server_join_requests_user_idx
  ON public.server_join_requests(user_id, created_at DESC);

-- =========================================================
-- 4. UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_server_join_request_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER server_join_requests_set_updated_at
BEFORE UPDATE ON public.server_join_requests
FOR EACH ROW
EXECUTE FUNCTION public.set_server_join_request_updated_at();

-- =========================================================
-- 5. ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.server_join_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.server_join_requests FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.server_join_requests TO authenticated;

CREATE POLICY join_requests_select_own_or_owner
ON public.server_join_requests
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.is_server_owner(server_id)
);

-- No direct INSERT, UPDATE, or DELETE permissions.
-- All application changes go through controlled RPC functions.

-- =========================================================
-- 6. PUBLIC SERVER DISCOVERY
-- =========================================================

CREATE OR REPLACE FUNCTION public.discover_servers(
  p_search text DEFAULT NULL
)
RETURNS TABLE (
  server_id uuid,
  name text,
  slug text,
  description text,
  currency_code varchar,
  monthly_fee numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    s.id,
    s.name,
    s.slug,
    s.description,
    s.currency_code,
    s.monthly_fee
  FROM public.servers AS s
  WHERE s.status = 'active'
    AND s.is_public = true
    AND (
      NULLIF(btrim(p_search), '') IS NULL
      OR s.name ILIKE '%' || btrim(p_search) || '%'
      OR s.slug ILIKE '%' || btrim(p_search) || '%'
    )
  ORDER BY s.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.discover_servers(text)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.discover_servers(text)
  TO anon, authenticated;

-- =========================================================
-- 7. SUBMIT JOIN APPLICATION
-- =========================================================

CREATE OR REPLACE FUNCTION public.submit_server_join_request(
  p_server_id uuid,
  p_minecraft_username text,
  p_discord_username text DEFAULT NULL,
  p_message text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_request_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_minecraft_username IS NULL
    OR p_minecraft_username <> btrim(p_minecraft_username)
    OR char_length(p_minecraft_username) NOT BETWEEN 1 AND 32
  THEN
    RAISE EXCEPTION 'Invalid Minecraft username';
  END IF;

  IF p_discord_username IS NOT NULL
    AND (
      p_discord_username <> btrim(p_discord_username)
      OR char_length(p_discord_username) > 100
    )
  THEN
    RAISE EXCEPTION 'Invalid Discord username';
  END IF;

  IF p_message IS NOT NULL AND char_length(p_message) > 1000 THEN
    RAISE EXCEPTION 'Application message is too long';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.servers s
    WHERE s.id = p_server_id
      AND s.status = 'active'
      AND s.is_public = true
  ) THEN
    RAISE EXCEPTION 'Server is unavailable';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.server_memberships sm
    WHERE sm.server_id = p_server_id
      AND sm.user_id = v_user_id
      AND sm.access_status IN ('active', 'banned')
  ) THEN
    RAISE EXCEPTION 'You already have a membership for this server';
  END IF;

  INSERT INTO public.server_join_requests (
    server_id,
    user_id,
    minecraft_username,
    discord_username,
    message
  )
  VALUES (
    p_server_id,
    v_user_id,
    p_minecraft_username,
    NULLIF(p_discord_username, ''),
    NULLIF(p_message, '')
  )
  RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_server_join_request(
  uuid, text, text, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.submit_server_join_request(
  uuid, text, text, text
) TO authenticated;

-- =========================================================
-- 8. APPROVE APPLICATION
-- Creates player + account membership atomically.
-- Does NOT grant Minecraft access.
-- =========================================================

CREATE OR REPLACE FUNCTION public.approve_server_join_request(
  p_request_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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

  -- Create or reactivate the account's player membership.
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

  -- Reuse a matching manually-created player if one exists.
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

    SELECT id
    INTO v_player_id
    FROM public.players
    WHERE server_id = v_request.server_id
      AND user_id = v_request.user_id
      AND id <> v_player.id;

    IF FOUND THEN
      RAISE EXCEPTION 'This account already has another player record';
    END IF;

    UPDATE public.players
    SET
      user_id = v_request.user_id,
      discord_username = v_request.discord_username,
      status = 'active',
      payment_status = 'unpaid',
      game_access_status = 'blocked'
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
$$;

REVOKE ALL ON FUNCTION public.approve_server_join_request(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.approve_server_join_request(uuid)
  TO authenticated;

-- =========================================================
-- 9. REJECT APPLICATION
-- =========================================================

CREATE OR REPLACE FUNCTION public.reject_server_join_request(
  p_request_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid := auth.uid();
  v_request public.server_join_requests%ROWTYPE;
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
    RAISE EXCEPTION 'Only the server owner can reject applications';
  END IF;

  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Application is no longer pending';
  END IF;

  UPDATE public.server_join_requests
  SET
    status = 'rejected',
    reviewed_by = v_owner_id,
    reviewed_at = now()
  WHERE id = v_request.id;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_server_join_request(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.reject_server_join_request(uuid)
  TO authenticated;

COMMIT;
