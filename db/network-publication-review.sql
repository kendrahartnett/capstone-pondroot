-- RN7.2 additive migration. Apply AFTER network-publication.sql.
-- Not applied to production. No listing is published by this migration.
BEGIN;
REVOKE ALL ON pondroot_network.public_listing FROM PUBLIC;

CREATE OR REPLACE FUNCTION pondroot_network.decide_publication(actor text,job_id uuid,decision text,apply_url text,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF decision IS NULL OR decision NOT IN ('published','withdrawn') OR reason IS NULL OR length(trim(reason)) NOT BETWEEN 5 AND 300
 OR (apply_url IS NOT NULL AND (apply_url !~ '^https://' OR length(apply_url)>1000)) THEN RAISE EXCEPTION 'Invalid decision'; END IF;
 -- Serialize publication and existing opening decisions on the same row.
 PERFORM 1 FROM pondroot_network.opportunity WHERE id=job_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Opening not found'; END IF;
 IF decision='published' THEN
  PERFORM 1 FROM pondroot_network.partner_organization p JOIN pondroot_network.opportunity o ON o.organization_id=p.id
  WHERE o.id=job_id FOR SHARE OF p;
  IF NOT EXISTS(
   SELECT 1 FROM pondroot_network.opportunity o JOIN pondroot_network.partner_organization p ON p.id=o.organization_id
   WHERE o.id=job_id AND o.status='confirmed' AND o.confirmed_at IS NOT NULL AND o.reconfirm_due_at>now() AND o.expires_at>now()
   AND p.identity_status='verified' AND p.partnership_status='approved' AND p.suspension_status='none'
   AND p.review_due_at>now() AND p.relationship_review_due_at>now()
   AND EXISTS(SELECT 1 FROM pondroot_network.partner_representative r WHERE r.id=o.representative_id AND r.organization_id=p.id AND r.status='confirmed' AND r.authority_confirmed_at IS NOT NULL)
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence e WHERE e.organization_id=p.id AND e.kind='identity' AND e.next_review_at>now())
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence e WHERE e.organization_id=p.id AND e.independent_confirmation IS NOT NULL AND e.next_review_at>now())
  ) THEN RAISE EXCEPTION 'Current review required'; END IF;
 END IF;
 INSERT INTO pondroot_network.public_listing(opportunity_id,approved_by,approved_at,privacy_communication_acknowledged_at,status,public_application_url)
 VALUES(job_id,actor,now(),now(),decision,apply_url)
 ON CONFLICT(opportunity_id) DO UPDATE SET approved_by=actor,approved_at=now(),privacy_communication_acknowledged_at=now(),status=decision,public_application_url=apply_url;
 INSERT INTO pondroot_network.admin_decision(actor_subject,action_code,target_type,target_id,outcome,reason_code)
 VALUES(actor,'publication_decision','opportunity',job_id,decision,trim(reason));
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.publication_review(actor text,job_id uuid)
RETURNS TABLE(title text,organization text,location text,compensation text,duties text,requirements text,background_policy text,application_process text,publication_status text,application_url text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF NOT pondroot_network.is_admin(actor) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 RETURN QUERY SELECT o.title,p.display_name,o.location,o.compensation,o.duties,o.requirements,o.background_check_policy,o.application_process,coalesce(l.status,'draft'),l.public_application_url
 FROM pondroot_network.opportunity o JOIN pondroot_network.partner_organization p ON p.id=o.organization_id
 LEFT JOIN pondroot_network.public_listing l ON l.opportunity_id=o.id WHERE o.id=job_id;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.decide_publication(text,uuid,text,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.publication_review(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.decide_publication(text,uuid,text,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.publication_review(text,uuid) TO pondroot_network_app;
CREATE OR REPLACE FUNCTION pondroot_network.list_public_opportunities()
RETURNS TABLE(id uuid,title text,organization text,location text,compensation text,duties text,requirements text,background_policy text,application_process text,application_url text,reviewed_at timestamptz,expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT o.id,o.title,p.display_name,o.location,o.compensation,o.duties,o.requirements,
        o.background_check_policy,o.application_process,l.public_application_url,
        o.confirmed_at,o.expires_at
 FROM pondroot_network.public_listing l
 JOIN pondroot_network.opportunity o ON o.id=l.opportunity_id
 JOIN pondroot_network.partner_organization p ON p.id=o.organization_id
 WHERE l.status='published'
   AND p.identity_status='verified' AND p.partnership_status='approved'
   AND p.suspension_status='none'
   AND p.review_due_at>now() AND p.relationship_review_due_at>now()
   AND o.status='confirmed' AND o.confirmed_at IS NOT NULL
   AND o.reconfirm_due_at>now() AND o.expires_at>now()
   AND EXISTS(SELECT 1 FROM pondroot_network.partner_representative r
              WHERE r.id=o.representative_id AND r.organization_id=p.id AND r.status='confirmed' AND r.authority_confirmed_at IS NOT NULL)
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence e
              WHERE e.organization_id=p.id AND e.kind='identity' AND e.next_review_at>now())
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence e WHERE e.organization_id=p.id AND e.independent_confirmation IS NOT NULL AND e.next_review_at>now())
 ORDER BY o.confirmed_at DESC,o.id;
$fn$;


COMMIT;
