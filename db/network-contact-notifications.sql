-- Apply with migration owner to isolated RN5 development database after network-inquiries.sql.
-- Each contact inquiry and notification are created in one transaction.
CREATE TABLE IF NOT EXISTS pondroot_network.contact_notification (
 inquiry_id uuid PRIMARY KEY REFERENCES pondroot_network.general_contact_inquiry(id) ON DELETE CASCADE,
 category text NOT NULL,
 response_requested boolean NOT NULL,
 created_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent')),
 attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 lease_until timestamptz,
 sent_at timestamptz
);
REVOKE ALL ON pondroot_network.contact_notification FROM PUBLIC;
DO $roles$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_notification') THEN CREATE ROLE pondroot_network_notification NOLOGIN; END IF; END $roles$;
GRANT USAGE ON SCHEMA pondroot_network TO pondroot_network_notification;
CREATE OR REPLACE FUNCTION pondroot_network.submit_general_contact_with_notification(reply_name text,address text,wants_reply boolean,category text,note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE created uuid; received timestamptz;
BEGIN
 created := pondroot_network.submit_general_contact(reply_name,address,wants_reply,category,note);
 SELECT created_at INTO received FROM pondroot_network.general_contact_inquiry WHERE id=created;
 INSERT INTO pondroot_network.contact_notification(inquiry_id,category,response_requested,created_at) VALUES(created,category,wants_reply,received);
 RETURN created;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.submit_general_contact_with_notification(text,text,boolean,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.submit_general_contact_with_notification(text,text,boolean,text,text) TO pondroot_network_intake;
-- The old intake function remains callable by the wrapper's owner, but not the public runtime.
REVOKE EXECUTE ON FUNCTION pondroot_network.submit_general_contact(text,text,boolean,text,text) FROM pondroot_network_intake;
CREATE OR REPLACE FUNCTION pondroot_network.claim_contact_notification()
RETURNS TABLE(inquiry_id uuid,category text,response_requested boolean,created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 RETURN QUERY WITH candidate AS (
  SELECT n.inquiry_id FROM pondroot_network.contact_notification n
  WHERE (n.status='pending' AND n.next_attempt_at<=now()) OR (n.status='sending' AND n.lease_until<now())
  ORDER BY n.created_at FOR UPDATE SKIP LOCKED LIMIT 1
 ), claimed AS (
  UPDATE pondroot_network.contact_notification n SET status='sending',attempts=n.attempts+1,lease_until=now()+interval '2 minutes'
  FROM candidate c WHERE n.inquiry_id=c.inquiry_id
  RETURNING n.inquiry_id,n.category,n.response_requested,n.created_at
 ) SELECT c.inquiry_id,c.category,c.response_requested,c.created_at FROM claimed c;
END $fn$;
CREATE OR REPLACE FUNCTION pondroot_network.finish_contact_notification(target uuid,delivered boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE pondroot_network.contact_notification SET status=CASE WHEN delivered THEN 'sent' ELSE 'pending' END,
 sent_at=CASE WHEN delivered THEN now() ELSE sent_at END,lease_until=NULL,
 next_attempt_at=CASE WHEN delivered THEN next_attempt_at ELSE now()+least(interval '1 hour',attempts*interval '5 minutes') END
 WHERE inquiry_id=target AND status='sending';
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.claim_contact_notification() FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.finish_contact_notification(uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.claim_contact_notification() TO pondroot_network_notification;
GRANT EXECUTE ON FUNCTION pondroot_network.finish_contact_notification(uuid,boolean) TO pondroot_network_notification;
