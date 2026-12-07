-- RN7.4 draft. NETWORK project only, after network-publication-review.sql.
-- Separate private reader; never grant this to the public inventory or intake role.
BEGIN;
DO $role$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_introductions') THEN CREATE ROLE pondroot_network_introductions NOLOGIN; END IF;
END $role$;
-- Monotonic organization version: changing a contact then restoring old values
-- must never revive an earlier approval. Unrelated organizations are unaffected.
CREATE TABLE IF NOT EXISTS pondroot_network.introduction_eligibility_revision (
 organization_id uuid PRIMARY KEY REFERENCES pondroot_network.partner_organization(id) ON DELETE CASCADE,
 revision bigint NOT NULL DEFAULT 1
);
INSERT INTO pondroot_network.introduction_eligibility_revision(organization_id)
SELECT id FROM pondroot_network.partner_organization ON CONFLICT DO NOTHING;
REVOKE ALL ON pondroot_network.introduction_eligibility_revision FROM PUBLIC;
CREATE OR REPLACE FUNCTION pondroot_network.bump_introduction_eligibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE item jsonb;org_id uuid;
BEGIN
 IF TG_TABLE_NAME='partner_organization' AND TG_OP='DELETE' THEN RETURN NULL; END IF;
 item=CASE WHEN TG_OP='DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
 IF TG_TABLE_NAME='partner_organization' THEN org_id=(item->>'id')::uuid;
 ELSIF TG_TABLE_NAME='public_listing' THEN SELECT o.organization_id INTO org_id FROM pondroot_network.opportunity o WHERE o.id=(item->>'opportunity_id')::uuid;
 ELSE org_id=(item->>'organization_id')::uuid;
 END IF;
 IF org_id IS NOT NULL THEN
  INSERT INTO pondroot_network.introduction_eligibility_revision(organization_id,revision) VALUES(org_id,1)
  ON CONFLICT(organization_id) DO UPDATE SET revision=pondroot_network.introduction_eligibility_revision.revision+1;
 END IF;
 RETURN NULL;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.bump_introduction_eligibility() FROM PUBLIC;
DO $triggers$ DECLARE table_name text; BEGIN
 FOREACH table_name IN ARRAY ARRAY['partner_organization','partner_representative','verification_evidence','opportunity','public_listing'] LOOP
  EXECUTE format('DROP TRIGGER IF EXISTS introduction_eligibility_changed ON pondroot_network.%I',table_name);
  EXECUTE format('CREATE TRIGGER introduction_eligibility_changed AFTER INSERT OR UPDATE OR DELETE ON pondroot_network.%I FOR EACH ROW EXECUTE FUNCTION pondroot_network.bump_introduction_eligibility()',table_name);
 END LOOP;
END $triggers$;
CREATE OR REPLACE FUNCTION pondroot_network.lock_introduction_target(job_id uuid)
RETURNS TABLE(opportunity_id uuid,title text,organization text,recipient_id uuid,recipient_name text,recipient_role text,recipient_email text,fingerprint text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 -- Hold eligibility records until the caller commits/rolls back its transaction.
 -- PUBLIC listing predicate is still the single inventory eligibility source.
 PERFORM 1 FROM pondroot_network.opportunity WHERE id=job_id FOR SHARE;
 PERFORM 1 FROM pondroot_network.partner_organization p JOIN pondroot_network.opportunity o ON o.organization_id=p.id WHERE o.id=job_id FOR SHARE OF p;
 PERFORM 1 FROM pondroot_network.partner_representative r JOIN pondroot_network.opportunity o ON o.representative_id=r.id WHERE o.id=job_id FOR SHARE OF r;
 PERFORM 1 FROM pondroot_network.public_listing listing WHERE listing.opportunity_id=job_id FOR SHARE;
 PERFORM 1 FROM pondroot_network.verification_evidence e JOIN pondroot_network.opportunity o ON o.organization_id=e.organization_id WHERE o.id=job_id FOR SHARE OF e;
 PERFORM 1 FROM pondroot_network.introduction_eligibility_revision v JOIN pondroot_network.opportunity o ON o.organization_id=v.organization_id WHERE o.id=job_id FOR SHARE OF v;
 RETURN QUERY SELECT o.id,o.title,p.display_name,r.id,r.name,r.role,r.work_email,
 md5((to_jsonb(o)||jsonb_build_object('eligibilityRevision',(SELECT v.revision FROM pondroot_network.introduction_eligibility_revision v WHERE v.organization_id=p.id),'partner',to_jsonb(p),'recipient',to_jsonb(r),'listing',to_jsonb(l),'evidence',(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM pondroot_network.verification_evidence e WHERE e.organization_id=p.id)))::text)
 FROM pondroot_network.opportunity o
 JOIN pondroot_network.partner_organization p ON p.id=o.organization_id
 JOIN pondroot_network.partner_representative r ON r.id=o.representative_id
 JOIN pondroot_network.public_listing l ON l.opportunity_id=o.id
 WHERE o.id=job_id AND EXISTS(SELECT 1 FROM pondroot_network.list_public_opportunities() visible WHERE visible.id=o.id)
 AND r.status='confirmed' AND r.authority_confirmed_at IS NOT NULL;
END $fn$;
REVOKE ALL ON FUNCTION pondroot_network.lock_introduction_target(uuid) FROM PUBLIC;
GRANT USAGE ON SCHEMA pondroot_network TO pondroot_network_introductions;
GRANT EXECUTE ON FUNCTION pondroot_network.lock_introduction_target(uuid) TO pondroot_network_introductions;
COMMIT;
