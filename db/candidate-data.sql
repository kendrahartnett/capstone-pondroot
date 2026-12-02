-- Apply only to the dedicated candidate Neon database after Better Auth's
-- generated migration has created pondroot_candidate."user".
CREATE SCHEMA IF NOT EXISTS pondroot_candidate;

CREATE TABLE IF NOT EXISTS pondroot_candidate.candidate_resume (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  draft text NOT NULL CHECK (octet_length(draft) <= 1048576),
  revision integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE pondroot_candidate.candidate_resume ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
CREATE INDEX IF NOT EXISTS candidate_resume_owner ON pondroot_candidate.candidate_resume(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS pondroot_candidate.candidate_skill (
  id uuid PRIMARY KEY,
  user_id text NOT NULL REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('power','work')),
  explanation text NOT NULL CHECK (char_length(explanation) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS candidate_skill_owner ON pondroot_candidate.candidate_skill(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS candidate_skill_unique ON pondroot_candidate.candidate_skill(user_id,category,lower(name));

CREATE TABLE IF NOT EXISTS pondroot_candidate.candidate_progress (
  user_id text PRIMARY KEY REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
  document_status text NOT NULL DEFAULT 'not_started' CHECK (document_status IN ('not_started','gathering','ready')),
  ats_complete boolean NOT NULL DEFAULT false,
  application_complete boolean NOT NULL DEFAULT false,
  interview_complete boolean NOT NULL DEFAULT false,
  resources_explored boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON ALL TABLES IN SCHEMA pondroot_candidate FROM PUBLIC;
