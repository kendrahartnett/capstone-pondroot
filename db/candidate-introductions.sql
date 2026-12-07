-- RN7.4 additive draft. Candidate project ONLY; after candidate-employment-profile.sql.
-- No production application authorized. Runtime cannot alter approved content.
BEGIN;
CREATE TABLE IF NOT EXISTS pondroot_candidate.introduction (
 id uuid PRIMARY KEY,
 user_id text NOT NULL REFERENCES pondroot_candidate."user"(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 opportunity_id uuid NOT NULL,
 target jsonb NOT NULL CHECK(octet_length(target::text)<=8000),
 target_fingerprint text NOT NULL,
 recipient_email_hash text NOT NULL,
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object' AND octet_length(snapshot::text)<=12000),
 profile_revision integer NOT NULL CHECK(profile_revision>0),
 state text NOT NULL DEFAULT 'prepared' CHECK(state IN ('prepared','approved','cancelled','revoked','expired')),
 created_at timestamptz NOT NULL DEFAULT now(),
 approve_before timestamptz NOT NULL DEFAULT now()+interval '10 minutes',
 approved_at timestamptz,
 expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days',
 access_hash text UNIQUE,
 access_expires_at timestamptz,
 UNIQUE(user_id,request_id)
);
CREATE TABLE IF NOT EXISTS pondroot_candidate.introduction_outbox (
 introduction_id uuid PRIMARY KEY REFERENCES pondroot_candidate.introduction(id) ON DELETE CASCADE,
 state text NOT NULL DEFAULT 'held' CHECK(state IN ('held','blocked','cancelled')),
 checks integer NOT NULL DEFAULT 0 CHECK(checks>=0),
 checked_at timestamptz,
 reason text NOT NULL DEFAULT 'delivery_disabled' CHECK(reason IN ('delivery_disabled','approval_invalid','cancelled'))
);
CREATE TABLE IF NOT EXISTS pondroot_candidate.introduction_limit (
 subject text PRIMARY KEY,
 minute_start timestamptz NOT NULL DEFAULT date_trunc('minute',now()),
 day_start date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
 minute_count integer NOT NULL DEFAULT 1,
 day_count integer NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS introduction_owner ON pondroot_candidate.introduction(user_id,created_at DESC);
CREATE OR REPLACE FUNCTION pondroot_candidate.protect_introduction()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF (NEW.id,NEW.user_id,NEW.request_id,NEW.opportunity_id,NEW.target,NEW.target_fingerprint,NEW.recipient_email_hash,NEW.snapshot,NEW.profile_revision,NEW.created_at,NEW.approve_before,NEW.expires_at)
 IS DISTINCT FROM (OLD.id,OLD.user_id,OLD.request_id,OLD.opportunity_id,OLD.target,OLD.target_fingerprint,OLD.recipient_email_hash,OLD.snapshot,OLD.profile_revision,OLD.created_at,OLD.approve_before,OLD.expires_at)
 THEN RAISE EXCEPTION 'Approved copy is immutable'; END IF;
 IF OLD.state IN ('cancelled','revoked','expired') AND NEW.state<>OLD.state THEN RAISE EXCEPTION 'Permission cannot be restored'; END IF;
 IF OLD.state='approved' AND NEW.state='prepared' THEN RAISE EXCEPTION 'Approval cannot be reset'; END IF;
 RETURN NEW;
END $fn$;
DROP TRIGGER IF EXISTS introduction_immutable ON pondroot_candidate.introduction;
CREATE TRIGGER introduction_immutable BEFORE UPDATE ON pondroot_candidate.introduction FOR EACH ROW EXECUTE FUNCTION pondroot_candidate.protect_introduction();
REVOKE ALL ON pondroot_candidate.introduction,pondroot_candidate.introduction_outbox,pondroot_candidate.introduction_limit FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_candidate.protect_introduction() FROM PUBLIC;
GRANT SELECT,INSERT,DELETE ON pondroot_candidate.introduction TO pondroot_candidate_runtime;
GRANT UPDATE(state,approved_at) ON pondroot_candidate.introduction TO pondroot_candidate_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON pondroot_candidate.introduction_outbox,pondroot_candidate.introduction_limit TO pondroot_candidate_runtime;
-- No runtime grant to mint/change recipient access tokens. No delivery state exists.
CREATE OR REPLACE FUNCTION pondroot_candidate.clear_introduction_limit_for_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 DELETE FROM pondroot_candidate.introduction_limit WHERE subject='candidate:'||OLD.id;
 RETURN OLD;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_candidate.clear_introduction_limit_for_user() FROM PUBLIC;
DROP TRIGGER IF EXISTS candidate_introduction_limit_delete ON pondroot_candidate."user";
CREATE TRIGGER candidate_introduction_limit_delete BEFORE DELETE ON pondroot_candidate."user" FOR EACH ROW EXECUTE FUNCTION pondroot_candidate.clear_introduction_limit_for_user();
CREATE OR REPLACE FUNCTION pondroot_candidate.cleanup_introductions()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 DELETE FROM pondroot_candidate.introduction WHERE expires_at<=now() OR (state='prepared' AND approve_before<=now());
 DELETE FROM pondroot_candidate.introduction_limit WHERE day_start<(now() AT TIME ZONE 'UTC')::date-2;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_candidate.cleanup_introductions() FROM PUBLIC;
-- Assign cleanup execute to a dedicated maintenance role only after retention approval.
COMMIT;
