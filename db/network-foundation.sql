-- RN5 development migration draft; run after network-admin.sql with migration-owner credentials.
-- Never run against production without separate approval and a tested rollback plan.
CREATE TABLE IF NOT EXISTS pondroot_network.partnership_inquiry (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_name text NOT NULL CHECK (length(organization_name) BETWEEN 2 AND 160),
 contact_name text NOT NULL CHECK (length(contact_name) BETWEEN 2 AND 120),
 work_email text NOT NULL CHECK (length(work_email) BETWEEN 3 AND 254),
 website text CHECK (length(website) <= 300),
 contact_role text NOT NULL CHECK (length(contact_role) BETWEEN 2 AND 120),
 partnership_interest text NOT NULL CHECK (length(partnership_interest) BETWEEN 5 AND 500),
 message text NOT NULL CHECK (length(message) BETWEEN 10 AND 1500),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_review','active_discussion','declined','closed')),
 created_at timestamptz NOT NULL DEFAULT now(),
 last_meaningful_contact_at timestamptz,
 closed_at timestamptz,
 delete_after timestamptz DEFAULT (now() + interval '12 months'),
 CHECK (status <> 'active_discussion' OR delete_after IS NULL)
);
CREATE INDEX IF NOT EXISTS partnership_inquiry_status_idx ON pondroot_network.partnership_inquiry(status,created_at);
CREATE INDEX IF NOT EXISTS partnership_inquiry_delete_idx ON pondroot_network.partnership_inquiry(delete_after) WHERE delete_after IS NOT NULL;

CREATE TABLE IF NOT EXISTS pondroot_network.partner_organization (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), legal_name text NOT NULL CHECK(length(legal_name) BETWEEN 2 AND 180),
 display_name text NOT NULL CHECK(length(display_name) BETWEEN 2 AND 180), website text,
 genuine_presence_summary text, identity_status text NOT NULL DEFAULT 'unreviewed' CHECK(identity_status IN ('unreviewed','under_review','verified','rejected')),
 partnership_status text NOT NULL DEFAULT 'not_requested' CHECK(partnership_status IN ('not_requested','under_review','approved','rejected','withdrawn')),
 suspension_status text NOT NULL DEFAULT 'none' CHECK(suspension_status IN ('none','suspended')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 verified_at timestamptz, review_due_at timestamptz, relationship_review_due_at timestamptz, closed_at timestamptz,
 CHECK (identity_status <> 'verified' OR (verified_at IS NOT NULL AND review_due_at IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS pondroot_network.partner_representative (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES pondroot_network.partner_organization(id),
 name text NOT NULL, role text NOT NULL, work_email text NOT NULL, authority_source text NOT NULL,
 authority_confirmed_at timestamptz, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','withdrawn'))
);
CREATE TABLE IF NOT EXISTS pondroot_network.verification_evidence (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES pondroot_network.partner_organization(id),
 kind text NOT NULL, source_reference text NOT NULL, observed_at timestamptz NOT NULL,
 independent_confirmation text, limitations text, reviewer_subject text NOT NULL,
 next_review_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pondroot_network.verification_review (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES pondroot_network.partner_organization(id),
 reviewer_subject text NOT NULL, decision text NOT NULL CHECK(decision IN ('verified','rejected','suspended','needs_more_evidence')),
 findings text NOT NULL, limitations text, trigger text NOT NULL DEFAULT 'scheduled',
 reviewed_at timestamptz NOT NULL DEFAULT now(), next_review_at timestamptz NOT NULL,
 CHECK(next_review_at <= reviewed_at+interval '90 days')
);
CREATE TABLE IF NOT EXISTS pondroot_network.opportunity (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES pondroot_network.partner_organization(id),
 representative_id uuid REFERENCES pondroot_network.partner_representative(id),
 title text NOT NULL, genuine_opening_source text NOT NULL, duties text NOT NULL, compensation text NOT NULL,
 location text NOT NULL, schedule text, requirements text NOT NULL, background_check_policy text NOT NULL,
 application_process text NOT NULL, application_url text, employer_contact text NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','under_review','confirmed','suspended','withdrawn','expired')),
 confirmed_at timestamptz, reconfirm_due_at timestamptz, expires_at timestamptz,
 CHECK(status <> 'confirmed' OR (confirmed_at IS NOT NULL AND reconfirm_due_at IS NOT NULL AND reconfirm_due_at <= confirmed_at+interval '30 days'))
);
CREATE INDEX IF NOT EXISTS opportunity_due_idx ON pondroot_network.opportunity(reconfirm_due_at);
CREATE TABLE IF NOT EXISTS pondroot_network.admin_decision (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_subject text NOT NULL,
 action_code text NOT NULL, target_type text NOT NULL, target_id uuid NOT NULL,
 outcome text NOT NULL, reason_code text NOT NULL, explanation text CHECK(length(explanation)<=300),
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS pondroot_network.cleanup_health (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), last_success timestamptz NOT NULL,
 partnership_deleted integer NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION pondroot_network.submit_partnership_inquiry(
 org_name text, person_name text, address text, site text, person_role text, interest text, note text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.cleanup_health WHERE last_success > now()-interval '2 hours') THEN RAISE EXCEPTION 'Intake unavailable'; END IF;
 IF length(org_name) NOT BETWEEN 2 AND 160 OR length(person_name) NOT BETWEEN 2 AND 120 OR length(address) NOT BETWEEN 3 AND 254
 OR address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
 OR length(person_role) NOT BETWEEN 2 AND 120 OR length(interest) NOT BETWEEN 5 AND 500 OR length(note) NOT BETWEEN 10 AND 1500
 OR (site IS NOT NULL AND (length(site)>300 OR site !~ '^https://')) THEN RAISE EXCEPTION 'Invalid inquiry'; END IF;
 PERFORM pg_advisory_xact_lock(721650);
 IF (SELECT count(*) FROM pondroot_network.partnership_inquiry WHERE created_at > now()-interval '1 minute') >= 10 THEN RAISE EXCEPTION 'Intake temporarily limited'; END IF;
 INSERT INTO pondroot_network.partnership_inquiry(organization_name,contact_name,work_email,website,contact_role,partnership_interest,message)
 VALUES(trim(org_name),trim(person_name),lower(trim(address)),site,trim(person_role),trim(interest),trim(note)) RETURNING id INTO created;
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_partnership_inquiries(actor text)
RETURNS TABLE(id uuid,organization_name text,contact_name text,work_email text,website text,contact_role text,partnership_interest text,message text,status text,created_at timestamptz,delete_after timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT p.id,p.organization_name,p.contact_name,p.work_email,p.website,p.contact_role,p.partnership_interest,p.message,p.status,p.created_at,p.delete_after
 FROM pondroot_network.partnership_inquiry p ORDER BY p.created_at DESC LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.admin_overview(actor text)
RETURNS TABLE(inquiries bigint,organizations bigint,opportunities bigint,reviews_due bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT
   (SELECT count(*) FROM pondroot_network.partnership_inquiry),
   (SELECT count(*) FROM pondroot_network.partner_organization),
   (SELECT count(*) FROM pondroot_network.opportunity),
   (SELECT count(*) FROM pondroot_network.partner_organization WHERE review_due_at<=now() OR relationship_review_due_at<=now())
   +(SELECT count(*) FROM pondroot_network.opportunity WHERE reconfirm_due_at<=now());
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_organizations(actor text)
RETURNS TABLE(id uuid,legal_name text,display_name text,identity_status text,partnership_status text,suspension_status text,review_due_at timestamptz,relationship_review_due_at timestamptz,review_due boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT o.id,o.legal_name,o.display_name,o.identity_status,o.partnership_status,o.suspension_status,o.review_due_at,o.relationship_review_due_at,(o.review_due_at<=now() OR o.relationship_review_due_at<=now()) FROM pondroot_network.partner_organization o ORDER BY o.created_at DESC LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_opportunities(actor text)
RETURNS TABLE(id uuid,organization_name text,title text,status text,reconfirm_due_at timestamptz,expires_at timestamptz,review_due boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT o.id,p.display_name,o.title,o.status,o.reconfirm_due_at,o.expires_at,(o.reconfirm_due_at<=now() OR o.expires_at<=now()) FROM pondroot_network.opportunity o JOIN pondroot_network.partner_organization p ON p.id=o.organization_id ORDER BY o.id LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_decisions(actor text)
RETURNS TABLE(actor_subject text,action_code text,target_type text,target_id uuid,outcome text,reason_code text,occurred_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT d.actor_subject,d.action_code,d.target_type,d.target_id,d.outcome,d.reason_code,d.occurred_at FROM pondroot_network.admin_decision d ORDER BY d.occurred_at DESC LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.update_partnership_inquiry(actor text,inquiry_id uuid,new_status text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE old_status text;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF new_status NOT IN ('in_review','active_discussion','declined','closed') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT status INTO old_status FROM pondroot_network.partnership_inquiry WHERE id=inquiry_id FOR UPDATE;
 IF old_status IS NULL THEN RAISE EXCEPTION 'Inquiry not found'; END IF;
 IF old_status IN ('closed','declined') THEN RAISE EXCEPTION 'Closed inquiry cannot be reopened'; END IF;
 UPDATE pondroot_network.partnership_inquiry SET status=new_status,
   delete_after=CASE WHEN new_status='active_discussion' THEN NULL WHEN new_status IN ('closed','declined') THEN now()+interval '12 months' ELSE delete_after END,
   closed_at=CASE WHEN new_status IN ('closed','declined') THEN now() ELSE NULL END
 WHERE id=inquiry_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code)
 VALUES(actor,'inquiry_status','partnership_inquiry',inquiry_id,new_status,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.record_partnership_contact(actor text,inquiry_id uuid,summary text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE current_status text;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF length(trim(summary)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Substantive contact summary required'; END IF;
 SELECT status INTO current_status FROM pondroot_network.partnership_inquiry WHERE id=inquiry_id FOR UPDATE;
 IF current_status IS NULL OR current_status IN ('declined','closed') THEN RAISE EXCEPTION 'Inquiry unavailable'; END IF;
 UPDATE pondroot_network.partnership_inquiry SET last_meaningful_contact_at=now(),
 delete_after=CASE WHEN current_status='active_discussion' THEN NULL ELSE now()+interval '12 months' END WHERE id=inquiry_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code)
 VALUES(actor,'meaningful_contact','partnership_inquiry',inquiry_id,'recorded',trim(summary));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.create_organization(actor text,legal text,display text,site text,presence text,reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF length(trim(legal)) NOT BETWEEN 2 AND 180 OR length(trim(display)) NOT BETWEEN 2 AND 180 OR length(trim(presence)) NOT BETWEEN 10 AND 1000 OR length(trim(reason)) NOT BETWEEN 5 AND 300 OR (site IS NOT NULL AND site !~ '^https://') THEN RAISE EXCEPTION 'Invalid organization'; END IF;
 INSERT INTO pondroot_network.partner_organization(legal_name,display_name,website,genuine_presence_summary,identity_status,partnership_status)
 VALUES(trim(legal),trim(display),site,trim(presence),'under_review','not_requested') RETURNING id INTO created;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'create','organization',created,'under_review',trim(reason));
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.add_representative(actor text,org_id uuid,person text,person_role text,address text,authority text,confirmed boolean,reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.partner_organization WHERE id=org_id) OR length(trim(person)) NOT BETWEEN 2 AND 120 OR length(trim(person_role)) NOT BETWEEN 2 AND 120 OR length(trim(address)) NOT BETWEEN 3 AND 254 OR length(trim(authority)) NOT BETWEEN 10 AND 500 OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid representative'; END IF;
 INSERT INTO pondroot_network.partner_representative(organization_id,name,role,work_email,authority_source,authority_confirmed_at,status)
 VALUES(org_id,trim(person),trim(person_role),lower(trim(address)),trim(authority),CASE WHEN confirmed THEN now() ELSE NULL END,CASE WHEN confirmed THEN 'confirmed' ELSE 'pending' END) RETURNING id INTO created;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'representative','representative',created,CASE WHEN confirmed THEN 'confirmed' ELSE 'pending' END,trim(reason));
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.add_evidence(actor text,org_id uuid,evidence_kind text,source text,independent text,limits text,reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.partner_organization WHERE id=org_id) OR evidence_kind NOT IN ('identity','independent_presence','authority','other') OR length(trim(source)) NOT BETWEEN 10 AND 500 OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid evidence'; END IF;
 INSERT INTO pondroot_network.verification_evidence(organization_id,kind,source_reference,observed_at,independent_confirmation,limitations,reviewer_subject,next_review_at)
 VALUES(org_id,evidence_kind,trim(source),now(),nullif(trim(independent),''),nullif(trim(limits),''),actor,now()+interval '90 days') RETURNING id INTO created;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'evidence','verification_evidence',created,'recorded',trim(reason));
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.review_organization(actor text,org_id uuid,decision text,findings text,limits text,review_trigger text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('verified','rejected','needs_more_evidence') OR review_trigger NOT IN ('scheduled','material_change','complaint','initial') OR length(trim(findings)) NOT BETWEEN 10 AND 1000 OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid review'; END IF;
 PERFORM 1 FROM pondroot_network.partner_organization WHERE id=org_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Organization not found'; END IF;
 IF decision='verified' AND NOT (
   EXISTS(SELECT 1 FROM pondroot_network.verification_evidence WHERE organization_id=org_id AND kind='identity' AND next_review_at>now())
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence WHERE organization_id=org_id AND independent_confirmation IS NOT NULL AND next_review_at>now())
   AND EXISTS(SELECT 1 FROM pondroot_network.partner_representative WHERE organization_id=org_id AND status='confirmed' AND authority_confirmed_at IS NOT NULL)
 ) THEN RAISE EXCEPTION 'Verification evidence incomplete'; END IF;
 INSERT INTO pondroot_network.verification_review(organization_id,reviewer_subject,decision,findings,limitations,trigger,next_review_at)
 VALUES(org_id,actor,CASE WHEN decision='needs_more_evidence' THEN 'needs_more_evidence' ELSE decision END,trim(findings),nullif(trim(limits),''),review_trigger,now()+interval '90 days');
 UPDATE pondroot_network.partner_organization SET identity_status=CASE WHEN decision='needs_more_evidence' THEN 'under_review' ELSE decision END,
 verified_at=CASE WHEN decision='verified' THEN now() ELSE NULL END,review_due_at=CASE WHEN decision='verified' THEN now()+interval '90 days' ELSE NULL END,
 updated_at=now() WHERE id=org_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'identity_review','organization',org_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.decide_partnership(actor text,org_id uuid,decision text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE current_identity text;due timestamptz;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('approved','rejected','suspended','withdrawn') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT identity_status,review_due_at INTO current_identity,due FROM pondroot_network.partner_organization WHERE id=org_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Organization not found'; END IF;
 IF decision='approved' AND (current_identity<>'verified' OR due<=now() OR due IS NULL) THEN RAISE EXCEPTION 'Current verification required'; END IF;
 UPDATE pondroot_network.partner_organization SET
 partnership_status=CASE WHEN decision IN ('approved','rejected','withdrawn') THEN decision ELSE partnership_status END,
 suspension_status=CASE WHEN decision='suspended' THEN 'suspended' WHEN decision='approved' THEN 'none' ELSE suspension_status END,
 relationship_review_due_at=CASE WHEN decision='approved' THEN now()+interval '1 year' ELSE relationship_review_due_at END,
 closed_at=CASE WHEN decision IN ('rejected','withdrawn') THEN now() ELSE closed_at END,updated_at=now() WHERE id=org_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'partnership_decision','organization',org_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.create_opportunity(actor text,org_id uuid,job_title text,opening_source text,job_duties text,pay text,place text,job_requirements text,background_policy text,apply_process text,contact text,reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.partner_organization WHERE id=org_id) OR length(trim(reason)) NOT BETWEEN 5 AND 300 OR
 length(trim(job_title)) NOT BETWEEN 2 AND 160 OR length(trim(opening_source)) NOT BETWEEN 10 AND 500 OR length(trim(job_duties)) NOT BETWEEN 10 AND 1500 OR length(trim(pay)) NOT BETWEEN 2 AND 200 OR length(trim(place)) NOT BETWEEN 2 AND 200 OR length(trim(job_requirements)) NOT BETWEEN 5 AND 1000 OR length(trim(background_policy)) NOT BETWEEN 5 AND 1000 OR length(trim(apply_process)) NOT BETWEEN 5 AND 1000 OR length(trim(contact)) NOT BETWEEN 3 AND 254 THEN RAISE EXCEPTION 'Incomplete opportunity'; END IF;
 INSERT INTO pondroot_network.opportunity(organization_id,title,genuine_opening_source,duties,compensation,location,requirements,background_check_policy,application_process,employer_contact)
 VALUES(org_id,trim(job_title),trim(opening_source),trim(job_duties),trim(pay),trim(place),trim(job_requirements),trim(background_policy),trim(apply_process),trim(contact)) RETURNING id INTO created;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'create','opportunity',created,'draft',trim(reason));
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.decide_opportunity(actor text,opportunity_id uuid,decision text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE org_id uuid;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('confirmed','suspended','withdrawn') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT organization_id INTO org_id FROM pondroot_network.opportunity WHERE id=opportunity_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Opportunity not found'; END IF;
 IF decision='confirmed' AND NOT EXISTS(SELECT 1 FROM pondroot_network.partner_organization WHERE id=org_id AND identity_status='verified' AND partnership_status='approved' AND suspension_status='none' AND review_due_at>now()) THEN RAISE EXCEPTION 'Current partner verification required'; END IF;
 UPDATE pondroot_network.opportunity SET status=decision,confirmed_at=CASE WHEN decision='confirmed' THEN now() ELSE confirmed_at END,
 reconfirm_due_at=CASE WHEN decision='confirmed' THEN now()+interval '30 days' ELSE reconfirm_due_at END,
 expires_at=CASE WHEN decision='confirmed' THEN now()+interval '30 days' ELSE expires_at END WHERE id=opportunity_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'opportunity_decision','opportunity',opportunity_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.cleanup()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE p integer;
BEGIN
 UPDATE pondroot_network.partner_organization SET identity_status='under_review',suspension_status='suspended',updated_at=now() WHERE review_due_at<=now() AND suspension_status='none';
 UPDATE pondroot_network.opportunity SET status='expired' WHERE status='confirmed' AND (reconfirm_due_at<=now() OR expires_at<=now());
 DELETE FROM pondroot_network.partnership_inquiry WHERE delete_after<=now();GET DIAGNOSTICS p=ROW_COUNT;
 INSERT INTO pondroot_network.cleanup_health(singleton,last_success,partnership_deleted)
 VALUES(true,now(),p) ON CONFLICT(singleton) DO UPDATE SET last_success=excluded.last_success,partnership_deleted=excluded.partnership_deleted;
END $fn$;

REVOKE ALL ON ALL TABLES IN SCHEMA pondroot_network FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA pondroot_network FROM PUBLIC;
-- Schema-scoped default REVOKE cannot undo PostgreSQL's global default
-- PUBLIC EXECUTE. Create each function and revoke PUBLIC in one transaction
-- before granting only the matching runtime group.
-- Provision distinct development roles and grant only: intake EXECUTE submit;
-- admin EXECUTE is_admin/list and later scoped decision functions; cleanup EXECUTE cleanup.
-- No role receives broad table DML, other-schema access or a browser credential.
