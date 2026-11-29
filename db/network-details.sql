-- RN5 development migration. Private organization review details.
-- Apply only to the verified isolated RN5 database as migration owner.
BEGIN;

CREATE OR REPLACE FUNCTION pondroot_network.get_organization(actor text,org_id uuid)
RETURNS TABLE(id uuid,legal_name text,display_name text,identity_status text,partnership_status text,suspension_status text,review_due_at timestamptz,relationship_review_due_at timestamptz,review_due boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT o.id,o.legal_name,o.display_name,o.identity_status,o.partnership_status,o.suspension_status,o.review_due_at,o.relationship_review_due_at,
   (o.review_due_at<=now() OR o.relationship_review_due_at<=now())
 FROM pondroot_network.partner_organization o WHERE o.id=org_id;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_representatives(actor text,org_id uuid)
RETURNS TABLE(id uuid,name text,role text,work_email text,authority_source text,authority_confirmed_at timestamptz,status text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT r.id,r.name,r.role,r.work_email,r.authority_source,r.authority_confirmed_at,r.status
 FROM pondroot_network.partner_representative r WHERE r.organization_id=org_id ORDER BY r.id;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_verification_evidence(actor text,org_id uuid)
RETURNS TABLE(id uuid,kind text,source_reference text,observed_at timestamptz,independent_confirmation text,limitations text,reviewer_subject text,next_review_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT e.id,e.kind,e.source_reference,e.observed_at,e.independent_confirmation,e.limitations,e.reviewer_subject,e.next_review_at
 FROM pondroot_network.verification_evidence e WHERE e.organization_id=org_id ORDER BY e.observed_at DESC,e.id;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.list_verification_reviews(actor text,org_id uuid)
RETURNS TABLE(id uuid,decision text,findings text,limitations text,trigger text,reviewed_at timestamptz,next_review_at timestamptz,reviewer_subject text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT v.id,v.decision,v.findings,v.limitations,v.trigger,v.reviewed_at,v.next_review_at,v.reviewer_subject
 FROM pondroot_network.verification_review v WHERE v.organization_id=org_id ORDER BY v.reviewed_at DESC,v.id;
END $fn$;

REVOKE ALL ON FUNCTION pondroot_network.get_organization(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.list_representatives(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.list_verification_evidence(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.list_verification_reviews(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.get_organization(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_representatives(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_verification_evidence(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_verification_reviews(text,uuid) TO pondroot_network_app;

COMMIT;
