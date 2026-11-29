-- RN5 development migration. Private retention and cleanup health summary.
BEGIN;

CREATE OR REPLACE FUNCTION pondroot_network.retention_status(actor text)
RETURNS TABLE(last_success timestamptz,partnership_due bigint,candidate_due bigint,general_due bigint,organization_due bigint,unresolved_support_due bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT h.last_success,
  (SELECT count(*) FROM pondroot_network.partnership_inquiry p WHERE p.delete_after<=now()),
  (SELECT count(*) FROM pondroot_network.candidate_support_inquiry c WHERE c.closed_at IS NOT NULL AND c.delete_after<=now()),
  (SELECT count(*) FROM pondroot_network.general_contact_inquiry g WHERE g.delete_after<=now()),
  (SELECT count(*) FROM pondroot_network.partner_organization o WHERE o.ever_approved AND o.delete_after<=now()),
  (SELECT count(*) FROM pondroot_network.candidate_support_inquiry c WHERE c.closed_at IS NULL AND c.next_review_at<=now())
 FROM pondroot_network.cleanup_health h WHERE h.singleton=true;
END $fn$;

REVOKE ALL ON FUNCTION pondroot_network.retention_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.retention_status(text) TO pondroot_network_app;

COMMIT;
