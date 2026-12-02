
CREATE OR REPLACE FUNCTION public.update_server_details(
  p_server_id uuid,
  p_name text,
  p_description text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name text;
  v_description text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'You must be signed in.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.servers s
    WHERE s.id = p_server_id
      AND s.owner_user_id = auth.uid()
      AND s.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Server not found or owner access required.';
  END IF;

  v_name := btrim(coalesce(p_name, ''));
  v_description := nullif(btrim(coalesce(p_description, '')), '');

  IF char_length(v_name) < 2 OR char_length(v_name) > 80 THEN
    RAISE EXCEPTION 'Server name must be between 2 and 80 characters.';
  END IF;

  IF v_description IS NOT NULL
    AND char_length(v_description) > 2000 THEN
    RAISE EXCEPTION 'Server description must not exceed 2000 characters.';
  END IF;

  UPDATE public.servers
  SET
    name = v_name,
    description = v_description,
    updated_at = now()
  WHERE id = p_server_id
    AND owner_user_id = auth.uid();

  RETURN jsonb_build_object(
    'name', v_name,
    'description', v_description
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_server_details(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_server_details(uuid, text, text)
TO authenticated;
