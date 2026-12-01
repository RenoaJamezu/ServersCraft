
BEGIN;

-- =========================================================
-- SERVER PLAYERS
-- Minecraft roster records are independent of ServersCraft
-- user accounts and server_memberships.
-- =========================================================

CREATE TABLE public.players (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    server_id uuid NOT NULL
        REFERENCES public.servers(id) ON DELETE CASCADE,

    minecraft_username text NOT NULL,
    discord_username text,

    status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'banned')),

    joined_at date NOT NULL DEFAULT CURRENT_DATE,
    notes text,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT players_minecraft_username_length_check
        CHECK (
            minecraft_username = btrim(minecraft_username)
            AND char_length(minecraft_username) BETWEEN 1 AND 32
        ),

    CONSTRAINT players_discord_username_length_check
        CHECK (
            discord_username IS NULL
            OR char_length(discord_username) <= 100
        ),

    CONSTRAINT players_notes_length_check
        CHECK (
            notes IS NULL
            OR char_length(notes) <= 2000
        ),

    CONSTRAINT players_server_id_id_unique
        UNIQUE (server_id, id)
);

-- Minecraft usernames must be unique within each server,
-- ignoring capitalization.
CREATE UNIQUE INDEX players_server_minecraft_username_unique_idx
    ON public.players (
        server_id,
        lower(minecraft_username)
    );

CREATE INDEX players_server_status_idx
    ON public.players (server_id, status);

CREATE INDEX players_server_joined_at_idx
    ON public.players (server_id, joined_at DESC);

-- =========================================================
-- UPDATED AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_player_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
    NEW.updated_at := pg_catalog.now();
    RETURN NEW;
END;
$function$;

CREATE TRIGGER players_set_updated_at
    BEFORE UPDATE ON public.players
    FOR EACH ROW
    EXECUTE FUNCTION public.set_player_updated_at();

-- =========================================================
-- ROW LEVEL SECURITY
-- Initial policy: only the server owner can manage players.
-- Staff permissions can be added in a later migration.
-- =========================================================

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.players
    FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE public.players
    TO authenticated;

CREATE POLICY players_select_owner
    ON public.players
    FOR SELECT
    TO authenticated
    USING (
        public.is_server_owner(server_id)
    );

CREATE POLICY players_insert_owner
    ON public.players
    FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_server_owner(server_id)
    );

CREATE POLICY players_update_owner
    ON public.players
    FOR UPDATE
    TO authenticated
    USING (
        public.is_server_owner(server_id)
    )
    WITH CHECK (
        public.is_server_owner(server_id)
    );

COMMENT ON TABLE public.players IS
    'Minecraft player roster records managed independently of ServersCraft user accounts.';

COMMENT ON COLUMN public.players.minecraft_username IS
    'Minecraft username, unique per server without case sensitivity.';

COMMENT ON COLUMN public.players.status IS
    'Roster status: active, inactive, or banned.';

COMMENT ON COLUMN public.players.joined_at IS
    'Date the Minecraft player joined the server.';

COMMIT;
