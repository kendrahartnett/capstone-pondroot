-- RN6 development migration draft. Apply only after verifying the isolated development target.
-- Publication needs a separate owner-approved operational process; this migration publishes nothing.
CREATE TABLE IF NOT EXISTS pondroot_network.public_listing (
 opportunity_id uuid PRIMARY KEY REFERENCES pondroot_network.opportunity(id),
 approved_by text NOT NULL,
 approved_at timestamptz NOT NULL,
 privacy_communication_acknowledged_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','withdrawn')),
 public_application_url text CHECK(public_application_url IS NULL OR public_application_url ~ '^https://'),
 created_at timestamptz NOT NULL DEFAULT now()
);

-- Only candidate-safe fields are returned. No representative, contact, source evidence,
-- internal notes, inquiry, or candidate data can be selected through this function.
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
              WHERE r.id=o.representative_id AND r.organization_id=p.id AND r.status='confirmed')
   AND EXISTS(SELECT 1 FROM pondroot_network.verification_evidence e
              WHERE e.organization_id=p.id AND e.next_review_at>now())
 ORDER BY o.confirmed_at DESC,o.id;
$fn$;

-- PostgreSQL grants EXECUTE on new functions to PUBLIC unless explicitly revoked.
REVOKE ALL ON FUNCTION pondroot_network.list_public_opportunities() FROM PUBLIC;
DO $roles$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_public') THEN
  CREATE ROLE pondroot_network_public NOLOGIN;
 END IF;
END $roles$;
GRANT USAGE ON SCHEMA pondroot_network TO pondroot_network_public;
GRANT EXECUTE ON FUNCTION pondroot_network.list_public_opportunities() TO pondroot_network_public;
-- Provision a separate public LOGIN role out of band; grant only this NOLOGIN role.
-- Verify the LOGIN role cannot execute private admin or intake functions and has no table grants.
