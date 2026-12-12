BEGIN;

CREATE SCHEMA IF NOT EXISTS mitis_private;

CREATE TABLE IF NOT EXISTS mitis_private.google_workspace_tokens (
    user_id uuid PRIMARY KEY REFERENCES public.usuarios(id) ON DELETE CASCADE,
    refresh_token_encrypted text NOT NULL,
    access_token_encrypted text,
    access_token_expires_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE mitis_private.google_workspace_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE mitis_private.google_workspace_tokens FROM PUBLIC, anon, authenticated;

COMMIT;