-- RN5 approved candidate-support and general-contact intake, development first.
-- Apply only to the verified isolated RN5 development database until production
-- activation receives separate approval.
CREATE TABLE IF NOT EXISTS pondroot_network.candidate_support_inquiry (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text CHECK(length(name)<=120),
 reply_email text CHECK(length(reply_email)<=254), response_requested boolean NOT NULL DEFAULT false,
 help_type text NOT NULL CHECK(help_type IN ('resume_documents','application','interview','resources','accessibility','other')),
 message text NOT NULL CHECK(length(message) BETWEEN 10 AND 1500),
 preferred_contact_method text CHECK(length(preferred_contact_method)<=80),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_review','closed')),
 created_at timestamptz NOT NULL DEFAULT now(), next_review_at timestamptz NOT NULL DEFAULT (now()+interval '30 days'),
 closed_at timestamptz, delete_after timestamptz,
 CHECK (NOT response_requested OR reply_email IS NOT NULL),
 CHECK ((closed_at IS NULL AND delete_after IS NULL) OR (closed_at IS NOT NULL AND delete_after <= closed_at+interval '90 days'))
);
CREATE TABLE IF NOT EXISTS pondroot_network.general_contact_inquiry (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text CHECK(length(name)<=120),
 reply_email text CHECK(length(reply_email)<=254), response_requested boolean NOT NULL DEFAULT false,
 category text NOT NULL CHECK(category IN ('general','feedback','technical','partnership','other')),
 message text NOT NULL CHECK(length(message) BETWEEN 10 AND 1500),
 status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','in_review','closed')),
 created_at timestamptz NOT NULL DEFAULT now(), last_meaningful_contact_at timestamptz,
 closed_at timestamptz, delete_after timestamptz NOT NULL DEFAULT (now()+interval '12 months'),
 CHECK (NOT response_requested OR reply_email IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS candidate_support_review_idx ON pondroot_network.candidate_support_inquiry(next_review_at) WHERE closed_at IS NULL;
CREATE INDEX IF NOT EXISTS candidate_support_delete_idx ON pondroot_network.candidate_support_inquiry(delete_after) WHERE delete_after IS NOT NULL;
CREATE INDEX IF NOT EXISTS general_contact_delete_idx ON pondroot_network.general_contact_inquiry(delete_after);

CREATE OR REPLACE FUNCTION pondroot_network.submit_candidate_support(reply_name text,address text,wants_reply boolean,category text,note text,contact_method text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.cleanup_health WHERE last_success > now()-interval '2 hours') THEN RAISE EXCEPTION 'Intake unavailable'; END IF;
 IF (wants_reply AND (address IS NULL OR address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')) OR length(coalesce(reply_name,''))>120 OR length(coalesce(address,''))>254 OR
 category NOT IN ('resume_documents','application','interview','resources','accessibility','other') OR length(trim(note)) NOT BETWEEN 10 AND 1500 OR length(coalesce(contact_method,''))>80 THEN RAISE EXCEPTION 'Invalid inquiry'; END IF;
 PERFORM pg_advisory_xact_lock(721651);
 IF (SELECT count(*) FROM pondroot_network.candidate_support_inquiry WHERE created_at>now()-interval '1 minute')>=10 THEN RAISE EXCEPTION 'Intake temporarily limited'; END IF;
 INSERT INTO pondroot_network.candidate_support_inquiry(name,reply_email,response_requested,help_type,message,preferred_contact_method)
 VALUES(nullif(trim(reply_name),''),nullif(lower(trim(address)),''),wants_reply,category,trim(note),nullif(trim(contact_method),'')) RETURNING id INTO created;
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.submit_general_contact(reply_name text,address text,wants_reply boolean,category text,note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pondroot_network.cleanup_health WHERE last_success > now()-interval '2 hours') THEN RAISE EXCEPTION 'Intake unavailable'; END IF;
 IF (wants_reply AND (address IS NULL OR address !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')) OR length(coalesce(reply_name,''))>120 OR length(coalesce(address,''))>254 OR
 category NOT IN ('general','feedback','technical','partnership','other') OR length(trim(note)) NOT BETWEEN 10 AND 1500 THEN RAISE EXCEPTION 'Invalid inquiry'; END IF;
 PERFORM pg_advisory_xact_lock(721652);
 IF (SELECT count(*) FROM pondroot_network.general_contact_inquiry WHERE created_at>now()-interval '1 minute')>=10 THEN RAISE EXCEPTION 'Intake temporarily limited'; END IF;
 INSERT INTO pondroot_network.general_contact_inquiry(name,reply_email,response_requested,category,message)
 VALUES(nullif(trim(reply_name),''),nullif(lower(trim(address)),''),wants_reply,category,trim(note)) RETURNING id INTO created;
 RETURN created;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_candidate_support(actor text)
RETURNS TABLE(id uuid,name text,reply_email text,response_requested boolean,help_type text,message text,preferred_contact_method text,status text,created_at timestamptz,next_review_at timestamptz,delete_after timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT c.id,c.name,c.reply_email,c.response_requested,c.help_type,c.message,c.preferred_contact_method,c.status,c.created_at,c.next_review_at,c.delete_after FROM pondroot_network.candidate_support_inquiry c ORDER BY c.created_at DESC LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_general_contact(actor text)
RETURNS TABLE(id uuid,name text,reply_email text,response_requested boolean,category text,message text,status text,created_at timestamptz,last_meaningful_contact_at timestamptz,delete_after timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT g.id,g.name,g.reply_email,g.response_requested,g.category,g.message,g.status,g.created_at,g.last_meaningful_contact_at,g.delete_after FROM pondroot_network.general_contact_inquiry g ORDER BY g.created_at DESC LIMIT 100;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.admin_overview_v2(actor text)
RETURNS TABLE(partnership_inquiries bigint,candidate_support_inquiries bigint,general_contact_inquiries bigint,organizations bigint,opportunities bigint,reviews_due bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT
 (SELECT count(*) FROM pondroot_network.partnership_inquiry),
 (SELECT count(*) FROM pondroot_network.candidate_support_inquiry),
 (SELECT count(*) FROM pondroot_network.general_contact_inquiry),
 (SELECT count(*) FROM pondroot_network.partner_organization),
 (SELECT count(*) FROM pondroot_network.opportunity),
 (SELECT count(*) FROM pondroot_network.partner_organization WHERE review_due_at<=now() OR relationship_review_due_at<=now())
 +(SELECT count(*) FROM pondroot_network.opportunity WHERE reconfirm_due_at<=now())
 +(SELECT count(*) FROM pondroot_network.candidate_support_inquiry WHERE closed_at IS NULL AND next_review_at<=now());
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.decide_candidate_support(actor text,inquiry_id uuid,decision text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE old_status text;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('in_review','closed') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT status INTO old_status FROM pondroot_network.candidate_support_inquiry WHERE id=inquiry_id FOR UPDATE;
 IF old_status IS NULL OR old_status='closed' THEN RAISE EXCEPTION 'Inquiry unavailable'; END IF;
 UPDATE pondroot_network.candidate_support_inquiry SET status=decision,
 closed_at=CASE WHEN decision='closed' THEN now() ELSE NULL END,
 delete_after=CASE WHEN decision='closed' THEN now()+interval '90 days' ELSE NULL END,
 next_review_at=CASE WHEN decision='closed' THEN now() ELSE now()+interval '30 days' END WHERE id=inquiry_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'candidate_support_decision','candidate_support_inquiry',inquiry_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.decide_general_contact(actor text,inquiry_id uuid,decision text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE old_status text;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision NOT IN ('in_review','closed') OR length(trim(reason)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 SELECT status INTO old_status FROM pondroot_network.general_contact_inquiry WHERE id=inquiry_id FOR UPDATE;
 IF old_status IS NULL OR old_status='closed' THEN RAISE EXCEPTION 'Inquiry unavailable'; END IF;
 UPDATE pondroot_network.general_contact_inquiry SET status=decision,closed_at=CASE WHEN decision='closed' THEN now() ELSE NULL END WHERE id=inquiry_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'general_contact_decision','general_contact_inquiry',inquiry_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.record_general_contact(actor text,inquiry_id uuid,summary text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE old_status text;
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF length(trim(summary)) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'Substantive contact summary required'; END IF;
 SELECT status INTO old_status FROM pondroot_network.general_contact_inquiry WHERE id=inquiry_id FOR UPDATE;
 IF old_status IS NULL OR old_status='closed' THEN RAISE EXCEPTION 'Inquiry unavailable'; END IF;
 UPDATE pondroot_network.general_contact_inquiry SET last_meaningful_contact_at=now(),delete_after=now()+interval '12 months' WHERE id=inquiry_id;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code) VALUES(actor,'meaningful_contact','general_contact_inquiry',inquiry_id,'recorded',trim(summary));
END $fn$;
