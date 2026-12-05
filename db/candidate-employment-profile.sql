-- RN7.1 additive candidate migration. NOT approved for production application.
-- Verify candidate target and validate in an isolated schema-only branch first.
BEGIN;
CREATE TABLE IF NOT EXISTS pondroot_candidate.employment_profile (
 user_id text PRIMARY KEY REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 profile jsonb NOT NULL CHECK(jsonb_typeof(profile)='object' AND octet_length(profile::text)<=24000),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pondroot_candidate.employment_profile_limit (
 user_id text PRIMARY KEY REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 window_start timestamptz NOT NULL DEFAULT date_trunc('minute',now()),
 count integer NOT NULL DEFAULT 0 CHECK(count>=0)
);
CREATE TABLE IF NOT EXISTS pondroot_candidate.employment_profile_event (
 id uuid PRIMARY KEY,
 user_id text NOT NULL REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 profile_revision integer NOT NULL CHECK(profile_revision>0),
 event text NOT NULL CHECK(event IN ('off','interested','paused','withdrawn')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS employment_profile_event_owner ON pondroot_candidate.employment_profile_event(user_id,created_at DESC);
REVOKE ALL ON pondroot_candidate.employment_profile,pondroot_candidate.employment_profile_limit,pondroot_candidate.employment_profile_event FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE,DELETE ON pondroot_candidate.employment_profile,pondroot_candidate.employment_profile_limit TO pondroot_candidate_runtime;
GRANT SELECT,INSERT ON pondroot_candidate.employment_profile_event TO pondroot_candidate_runtime;
COMMIT;
