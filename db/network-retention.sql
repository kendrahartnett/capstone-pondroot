-- RN5 approved retention extension. Apply only after network-inquiries.sql on
-- the verified isolated development database. Production requires separate review.
ALTER TABLE pondroot_network.partner_organization ADD COLUMN IF NOT EXISTS ever_approved boolean NOT NULL DEFAULT false;
ALTER TABLE pondroot_network.partner_organization ADD COLUMN IF NOT EXISTS delete_after timestamptz;
CREATE INDEX IF NOT EXISTS partner_organization_delete_idx ON pondroot_network.partner_organization(delete_after) WHERE delete_after IS NOT NULL;
ALTER TABLE pondroot_network.cleanup_health ADD COLUMN IF NOT EXISTS candidate_deleted integer NOT NULL DEFAULT 0;
ALTER TABLE pondroot_network.cleanup_health ADD COLUMN IF NOT EXISTS general_deleted integer NOT NULL DEFAULT 0;
ALTER TABLE pondroot_network.cleanup_health ADD COLUMN IF NOT EXISTS organization_deleted integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION pondroot_network.decide_partnership(actor text,org_id uuid,decision text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE current_identity text;due timestamptz;previously_approved boolean;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('approved','rejected','suspended','withdrawn') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT identity_status,review_due_at,ever_approved INTO current_identity,due,previously_approved FROM pondroot_network.partner_organization WHERE id=org_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Organization not found'; END IF;
 IF decision='approved' AND (current_identity<>'verified' OR due<=now() OR due IS NULL) THEN RAISE EXCEPTION 'Current verification required'; END IF;
 UPDATE pondroot_network.partner_organization SET
 partnership_status=CASE WHEN decision IN ('approved','rejected','withdrawn') THEN decision ELSE partnership_status END,
 suspension_status=CASE WHEN decision='suspended' THEN 'suspended' WHEN decision='approved' THEN 'none' ELSE suspension_status END,
 ever_approved=ever_approved OR decision='approved',
 relationship_review_due_at=CASE WHEN decision='approved' THEN now()+interval '1 year' ELSE relationship_review_due_at END,
 closed_at=CASE WHEN decision IN ('rejected','withdrawn') THEN now() WHEN decision='approved' THEN NULL ELSE closed_at END,
 delete_after=CASE WHEN decision IN ('rejected','withdrawn') AND previously_approved THEN now()+interval '24 months' WHEN decision='approved' THEN NULL ELSE delete_after END,
 updated_at=now() WHERE id=org_id;
 IF decision IN ('rejected','withdrawn') THEN
   UPDATE pondroot_network.partner_representative SET name='Contact removed',role='Former representative',work_email='removed@example.invalid',authority_source='Removed after closure',status='withdrawn' WHERE organization_id=org_id;
   UPDATE pondroot_network.opportunity SET status='withdrawn',employer_contact='Contact removed' WHERE organization_id=org_id;
 END IF;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'partnership_decision','organization',org_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.cleanup()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE p integer;c integer;g integer;o integer;
BEGIN
 UPDATE pondroot_network.partner_organization SET identity_status='under_review',suspension_status='suspended',updated_at=now() WHERE review_due_at<=now() AND suspension_status='none';
 UPDATE pondroot_network.opportunity SET status='expired' WHERE status='confirmed' AND (reconfirm_due_at<=now() OR expires_at<=now());

 DELETE FROM pondroot_network.admin_decision WHERE target_type='partnership_inquiry' AND target_id IN (SELECT id FROM pondroot_network.partnership_inquiry WHERE delete_after<=now());
 DELETE FROM pondroot_network.admin_decision WHERE target_type='candidate_support_inquiry' AND target_id IN (SELECT id FROM pondroot_network.candidate_support_inquiry WHERE delete_after<=now());
 DELETE FROM pondroot_network.admin_decision WHERE target_type='general_contact_inquiry' AND target_id IN (SELECT id FROM pondroot_network.general_contact_inquiry WHERE delete_after<=now());
 DELETE FROM pondroot_network.partnership_inquiry WHERE delete_after<=now();GET DIAGNOSTICS p=ROW_COUNT;
 DELETE FROM pondroot_network.candidate_support_inquiry WHERE delete_after<=now() AND closed_at IS NOT NULL;GET DIAGNOSTICS c=ROW_COUNT;
 DELETE FROM pondroot_network.general_contact_inquiry WHERE delete_after<=now();GET DIAGNOSTICS g=ROW_COUNT;

 DELETE FROM pondroot_network.admin_decision WHERE target_type='representative' AND target_id IN (SELECT id FROM pondroot_network.partner_representative WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now()));
 DELETE FROM pondroot_network.admin_decision WHERE target_type='verification_evidence' AND target_id IN (SELECT id FROM pondroot_network.verification_evidence WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now()));
 DELETE FROM pondroot_network.admin_decision WHERE target_type='opportunity' AND target_id IN (SELECT id FROM pondroot_network.opportunity WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now()));
 DELETE FROM pondroot_network.admin_decision WHERE target_type='organization' AND target_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now());
 DELETE FROM pondroot_network.opportunity WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now());
 DELETE FROM pondroot_network.verification_review WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now());
 DELETE FROM pondroot_network.verification_evidence WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now());
 DELETE FROM pondroot_network.partner_representative WHERE organization_id IN (SELECT id FROM pondroot_network.partner_organization WHERE delete_after<=now());
 DELETE FROM pondroot_network.partner_organization WHERE delete_after<=now() AND ever_approved=true;GET DIAGNOSTICS o=ROW_COUNT;

 INSERT INTO pondroot_network.cleanup_health(singleton,last_success,partnership_deleted,candidate_deleted,general_deleted,organization_deleted)
 VALUES(true,now(),p,c,g,o) ON CONFLICT(singleton) DO UPDATE SET last_success=excluded.last_success,partnership_deleted=excluded.partnership_deleted,candidate_deleted=excluded.candidate_deleted,general_deleted=excluded.general_deleted,organization_deleted=excluded.organization_deleted;
END $fn$;

REVOKE ALL ON ALL TABLES IN SCHEMA pondroot_network FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA pondroot_network FROM PUBLIC;
