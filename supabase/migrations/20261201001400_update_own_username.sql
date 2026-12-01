
CREATE OR REPLACE FUNCTION public.update_own_username(
  p_username text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_username text;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_username := btrim(p_username);

  IF v_username IS NULL
     OR v_username !~ '^[A-Za-z0-9_]{3,20}$' THEN
    RAISE EXCEPTION
      'Username must be 3–20 characters and contain only letters, numbers, and underscores.';
  END IF;

  UPDATE public.profiles
  SET username = v_username
  WHERE id = v_user_id
  RETURNING username INTO v_username;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Your account profile could not be found.';
  END IF;

  RETURN v_username;

EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'That username is already taken.'
      USING ERRCODE = '23505';
END;
$$;

REVOKE ALL ON FUNCTION public.update_own_username(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_own_username(text)
TO authenticated;
