-- RN5 development migration. Apply only to the verified isolated RN5 database.
-- Keep function creation, PUBLIC revocation, and app grant in one transaction.
BEGIN;

CREATE OR REPLACE FUNCTION pondroot_network.list_due_reviews(actor text)
RETURNS TABLE(kind text, record_id uuid, label text, due_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT due.kind,due.record_id,due.label,due.due_at FROM (
 SELECT 'employer_verification'::text,o.id,o.display_name,o.review_due_at
   FROM pondroot_network.partner_organization o
   WHERE o.review_due_at<=now()
 UNION ALL
 SELECT 'partnership_relationship'::text,o.id,o.display_name,o.relationship_review_due_at
   FROM pondroot_network.partner_organization o
   WHERE o.partnership_status='approved' AND o.relationship_review_due_at<=now()
 UNION ALL
 SELECT 'opportunity'::text,j.id,j.title,j.reconfirm_due_at
   FROM pondroot_network.opportunity j
   WHERE j.status='confirmed' AND j.reconfirm_due_at<=now()
 UNION ALL
 SELECT 'candidate_support'::text,c.id,c.help_type,c.next_review_at
   FROM pondroot_network.candidate_support_inquiry c
   WHERE c.closed_at IS NULL AND c.next_review_at<=now()
 ) AS due(kind,record_id,label,due_at)
 ORDER BY due.due_at,due.kind,due.record_id
 LIMIT 200;
END $fn$;

REVOKE ALL ON FUNCTION pondroot_network.list_due_reviews(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.list_due_reviews(text) TO pondroot_network_app;

COMMIT;
