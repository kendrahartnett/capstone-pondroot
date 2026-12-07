-- RN7.5 additive draft, candidate project only, after candidate-introductions.sql.
-- No production application authorized.
BEGIN;
REVOKE INSERT ON pondroot_candidate.introduction FROM pondroot_candidate_runtime;
GRANT INSERT(id,user_id,request_id,opportunity_id,target,target_fingerprint,recipient_email_hash,snapshot,profile_revision)
 ON pondroot_candidate.introduction TO pondroot_candidate_runtime;
CREATE OR REPLACE FUNCTION pondroot_candidate.protect_introduction_queue()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF NEW.introduction_id<>OLD.introduction_id OR NEW.checks<OLD.checks
 OR (OLD.state='cancelled' AND NEW.state<>'cancelled')
 OR (OLD.state='blocked' AND NEW.state='held') THEN RAISE EXCEPTION 'Queue cannot be revived'; END IF;
 RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_candidate.protect_introduction_queue() FROM PUBLIC;
DROP TRIGGER IF EXISTS introduction_queue_terminal ON pondroot_candidate.introduction_outbox;
CREATE TRIGGER introduction_queue_terminal BEFORE UPDATE ON pondroot_candidate.introduction_outbox FOR EACH ROW EXECUTE FUNCTION pondroot_candidate.protect_introduction_queue();
CREATE OR REPLACE FUNCTION pondroot_candidate.clear_introduction_limit_for_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 DELETE FROM pondroot_candidate.introduction_limit WHERE subject IN ('candidate:'||OLD.id,'privacy:'||OLD.id);
 RETURN OLD;
END $fn$;
COMMIT;
