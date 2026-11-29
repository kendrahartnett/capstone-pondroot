-- RN5 role grants, development branch only. Run with migration-owner privileges
-- after network-admin.sql and network-foundation.sql. Provision unique login
-- roles and passwords out of band; never put credentials in this file.
DO $roles$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_app') THEN CREATE ROLE pondroot_network_app NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_intake') THEN CREATE ROLE pondroot_network_intake NOLOGIN; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='pondroot_network_cleanup') THEN CREATE ROLE pondroot_network_cleanup NOLOGIN; END IF;
END $roles$;

GRANT USAGE ON SCHEMA pondroot_network TO pondroot_network_app,pondroot_network_intake,pondroot_network_cleanup;
GRANT EXECUTE ON FUNCTION pondroot_network.is_admin(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.admin_overview(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_partnership_inquiries(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.update_partnership_inquiry(text,uuid,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.record_partnership_contact(text,uuid,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_organizations(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_opportunities(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_decisions(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.create_organization(text,text,text,text,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.add_representative(text,uuid,text,text,text,text,boolean,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.add_evidence(text,uuid,text,text,text,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.review_organization(text,uuid,text,text,text,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.decide_partnership(text,uuid,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.create_opportunity(text,uuid,text,text,text,text,text,text,text,text,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.decide_opportunity(text,uuid,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.submit_partnership_inquiry(text,text,text,text,text,text,text) TO pondroot_network_intake;
GRANT EXECUTE ON FUNCTION pondroot_network.submit_candidate_support(text,text,boolean,text,text,text) TO pondroot_network_intake;
GRANT EXECUTE ON FUNCTION pondroot_network.submit_general_contact(text,text,boolean,text,text) TO pondroot_network_intake;
GRANT EXECUTE ON FUNCTION pondroot_network.list_candidate_support(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_general_contact(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.admin_overview_v2(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_due_reviews(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.get_organization(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_representatives(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_verification_evidence(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.list_verification_reviews(text,uuid) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.retention_status(text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.decide_candidate_support(text,uuid,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.decide_general_contact(text,uuid,text,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.record_general_contact(text,uuid,text) TO pondroot_network_app;
GRANT EXECUTE ON FUNCTION pondroot_network.cleanup() TO pondroot_network_cleanup;

-- Provision pondroot_network_app_login and pondroot_network_intake_login as
-- separate LOGIN roles out of band; grant each only its matching NOLOGIN role.
-- Verify the actual LOGIN role inherits only the intended group role. Do not
-- make the migration owner or a broad Neon owner the application connection.
