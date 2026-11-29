-- Development-only activation after migration, role and cleanup tests pass.
-- In the isolated Neon development project, pg_cron is installed in neondb
-- after configuring cron.database_name=neondb on its compute and restarting.
-- Neon currently permits neondb_owner to register this job; the restricted
-- cleanup runtime can invoke cleanup() but cannot manage cron. Review a
-- dedicated production scheduler and compute-suspension behavior separately.
-- Do not run in production as part of this local phase.
SELECT pondroot_network.cleanup();
SELECT cron.schedule('pondroot-network-cleanup','0 * * * *','SELECT pondroot_network.cleanup()');
-- Confirm cron.job_run_details reports success and cleanup_health advances.
-- pg_cron runs only while its compute is active; a suspended compute can leave
-- health stale, making all three intake functions fail closed after two hours.
