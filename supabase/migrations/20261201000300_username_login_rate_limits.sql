
BEGIN;

CREATE TABLE public.username_login_rate_limits (
    bucket_key text PRIMARY KEY,
    window_started_at timestamptz NOT NULL,
    attempt_count integer NOT NULL CHECK (attempt_count > 0)
);

CREATE INDEX username_login_rate_limits_window_idx
    ON public.username_login_rate_limits (window_started_at);

ALTER TABLE public.username_login_rate_limits
    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.username_login_rate_limits
    FROM PUBLIC, anon, authenticated;


CREATE OR REPLACE FUNCTION public.consume_username_login_attempt(
    p_username_hash text,
    p_ip_hash text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_now timestamptz := pg_catalog.clock_timestamp();
    v_username_attempts integer;
    v_ip_attempts integer;
BEGIN
    IF p_username_hash IS NULL
       OR p_username_hash !~ '^[a-f0-9]{64}$'
       OR p_ip_hash IS NULL
       OR p_ip_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid rate-limit key'
            USING ERRCODE = '22023';
    END IF;

    -- Five attempts per username + IP in 15 minutes.
    INSERT INTO public.username_login_rate_limits AS current (
        bucket_key,
        window_started_at,
        attempt_count
    )
    VALUES (
        'username:' || p_username_hash || ':' || p_ip_hash,
        v_now,
        1
    )
    ON CONFLICT (bucket_key) DO UPDATE
    SET
        attempt_count = CASE
            WHEN current.window_started_at <= v_now - interval '15 minutes'
                THEN 1
            ELSE current.attempt_count + 1
        END,
        window_started_at = CASE
            WHEN current.window_started_at <= v_now - interval '15 minutes'
                THEN v_now
            ELSE current.window_started_at
        END
    RETURNING attempt_count INTO v_username_attempts;

    -- Twenty attempts per IP in 15 minutes.
    INSERT INTO public.username_login_rate_limits AS current (
        bucket_key,
        window_started_at,
        attempt_count
    )
    VALUES (
        'ip:' || p_ip_hash,
        v_now,
        1
    )
    ON CONFLICT (bucket_key) DO UPDATE
    SET
        attempt_count = CASE
            WHEN current.window_started_at <= v_now - interval '15 minutes'
                THEN 1
            ELSE current.attempt_count + 1
        END,
        window_started_at = CASE
            WHEN current.window_started_at <= v_now - interval '15 minutes'
                THEN v_now
            ELSE current.window_started_at
        END
    RETURNING attempt_count INTO v_ip_attempts;

    -- Remove at most 500 stale records per request.
    DELETE FROM public.username_login_rate_limits
    WHERE bucket_key IN (
        SELECT bucket_key
        FROM public.username_login_rate_limits
        WHERE window_started_at < v_now - interval '1 day'
        ORDER BY window_started_at
        LIMIT 500
    );

    RETURN v_username_attempts <= 5
       AND v_ip_attempts <= 20;
END;
$function$;

REVOKE ALL ON FUNCTION public.consume_username_login_attempt(text, text)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_username_login_attempt(text, text)
    TO service_role;

COMMIT;
