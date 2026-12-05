-- Additive migration. Run only after verifying the candidate database target,
-- testing in an isolated branch, and obtaining explicit owner approval.
BEGIN;
CREATE TABLE IF NOT EXISTS pondroot_candidate.candidate_application (
 id uuid PRIMARY KEY,
 user_id text NOT NULL REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 160),
 company text NOT NULL CHECK(char_length(company) BETWEEN 1 AND 160),
 url text NOT NULL DEFAULT '' CHECK(char_length(url)<=2048 AND (url='' OR url ~ '^https?://')),
 applied_on date,
 status text NOT NULL CHECK(status IN ('interested','applied','interview','follow_up','offer','closed')),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=1500),
 follow_up_on date,
 resume_id uuid REFERENCES pondroot_candidate.candidate_resume(id) ON DELETE SET NULL,
 opportunity_id uuid,
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS candidate_application_owner ON pondroot_candidate.candidate_application(user_id,updated_at DESC);
CREATE TABLE IF NOT EXISTS pondroot_candidate.candidate_application_limit (
 user_id text PRIMARY KEY REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 minute_window timestamptz NOT NULL DEFAULT date_trunc('minute',now()), minute_count integer NOT NULL DEFAULT 0,
 day_window date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date, day_count integer NOT NULL DEFAULT 0
);
REVOKE ALL ON pondroot_candidate.candidate_application,pondroot_candidate.candidate_application_limit FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE,DELETE ON pondroot_candidate.candidate_application,pondroot_candidate.candidate_application_limit TO pondroot_candidate_runtime;
COMMIT;
