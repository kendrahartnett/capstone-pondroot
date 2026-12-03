-- Apply after network-inquiry-rate-limit.sql with the capstone-pondroot production schema owner.
-- Stores an inquiry and its notification in one transaction; runtime roles have function-only access.
CREATE TABLE IF NOT EXISTS pondroot_network.partner_notification (
 inquiry_id uuid PRIMARY KEY REFERENCES pondroot_network.partnership_inquiry(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent')),
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 lease_until timestamptz,
 sent_at timestamptz
);
REVOKE ALL ON pondroot_network.partner_notification FROM PUBLIC;

CREATE OR REPLACE FUNCTION pondroot_network.submit_partner_with_notification(
 org_name text, person_name text, address text, site text, person_role text, interest text, note text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(721651);
 SELECT p.id INTO created FROM pondroot_network.partnership_inquiry p
 WHERE p.created_at > now()-interval '10 minutes'
  AND p.organization_name=trim(org_name) AND p.contact_name=trim(person_name)
  AND p.work_email=lower(trim(address)) AND p.website IS NOT DISTINCT FROM nullif(site,'')
  AND p.contact_role=trim(person_role) AND p.partnership_interest=trim(interest)
  AND p.message=trim(note) ORDER BY p.created_at DESC LIMIT 1;
 IF created IS NULL THEN
  created := pondroot_network.submit_partnership_inquiry(org_name,person_name,address,site,person_role,interest,note);
 END IF;
 INSERT INTO pondroot_network.partner_notification(inquiry_id) VALUES(created) ON CONFLICT DO NOTHING;
 RETURN created;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.submit_partner_with_notification(text,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.submit_partner_with_notification(text,text,text,text,text,text,text) TO pondroot_network_intake;
REVOKE EXECUTE ON FUNCTION pondroot_network.submit_partnership_inquiry(text,text,text,text,text,text,text) FROM pondroot_network_intake;

CREATE OR REPLACE FUNCTION pondroot_network.claim_partner_notification(target uuid DEFAULT NULL)
RETURNS TABLE(inquiry_id uuid,organization_name text,contact_name text,work_email text,website text,contact_role text,partnership_interest text,message text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 RETURN QUERY WITH candidate AS (
  SELECT n.inquiry_id FROM pondroot_network.partner_notification n
  WHERE (target IS NULL OR n.inquiry_id=target) AND
   ((n.status='pending' AND n.next_attempt_at<=now()) OR (n.status='sending' AND n.lease_until<now()))
  ORDER BY n.next_attempt_at FOR UPDATE SKIP LOCKED LIMIT 1
 ), claimed AS (
  UPDATE pondroot_network.partner_notification n SET status='sending',attempts=n.attempts+1,lease_until=now()+interval '2 minutes'
  FROM candidate c WHERE n.inquiry_id=c.inquiry_id RETURNING n.inquiry_id
 ) SELECT p.id,p.organization_name,p.contact_name,p.work_email,p.website,p.contact_role,p.partnership_interest,p.message
 FROM claimed c JOIN pondroot_network.partnership_inquiry p ON p.id=c.inquiry_id;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.finish_partner_notification(target uuid,delivered boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE pondroot_network.partner_notification SET status=CASE WHEN delivered THEN 'sent' ELSE 'pending' END,
  sent_at=CASE WHEN delivered THEN now() ELSE sent_at END,lease_until=NULL,
  next_attempt_at=CASE WHEN delivered THEN next_attempt_at ELSE now()+least(interval '1 hour',attempts*interval '5 minutes') END
 WHERE inquiry_id=target AND status='sending';
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.claim_partner_notification(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.finish_partner_notification(uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.claim_partner_notification(uuid) TO pondroot_network_notification;
GRANT EXECUTE ON FUNCTION pondroot_network.finish_partner_notification(uuid,boolean) TO pondroot_network_notification;
