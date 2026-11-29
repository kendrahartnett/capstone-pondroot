-- RN5 development migration draft. Do not apply to production without review.
-- Apply with a migration owner; provision restricted runtime credentials separately.
CREATE SCHEMA IF NOT EXISTS pondroot_network;
CREATE TABLE IF NOT EXISTS pondroot_network.admin_member (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_subject text NOT NULL UNIQUE CHECK (length(clerk_subject) BETWEEN 8 AND 128),
  active boolean NOT NULL DEFAULT false,
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by text NOT NULL,
  revoked_at timestamptz,
  revoked_by text,
  CHECK ((active AND revoked_at IS NULL) OR (NOT active))
);
REVOKE ALL ON SCHEMA pondroot_network FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA pondroot_network FROM PUBLIC;
CREATE OR REPLACE FUNCTION pondroot_network.is_admin(subject text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $fn$
  SELECT EXISTS (
    SELECT 1 FROM pondroot_network.admin_member
    WHERE clerk_subject = subject AND active = true AND revoked_at IS NULL
  );
$fn$;
REVOKE ALL ON FUNCTION pondroot_network.is_admin(text) FROM PUBLIC;
-- A separately provisioned restricted server role receives USAGE on the schema
-- and EXECUTE on this function only after a grant review. No direct table grants.
-- Do not point this role at pondroot_impact or pondroot_ai.
