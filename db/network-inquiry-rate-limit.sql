-- Apply after network-grants.sql and network-retention.sql as schema owner.
CREATE TABLE IF NOT EXISTS pondroot_network.inquiry_windows (
  client_hash text NOT NULL,
  route text NOT NULL,
  window_start timestamptz NOT NULL,
  calls integer NOT NULL DEFAULT 0,
  PRIMARY KEY (client_hash,route,window_start)
);

CREATE OR REPLACE FUNCTION pondroot_network.throttle_inquiry(client_key text, route_key text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE window_at timestamptz := date_trunc('hour',now());
BEGIN
  IF client_key IS NULL OR length(client_key)<>64 OR route_key NOT IN ('contact','support','partner') THEN RETURN false; END IF;
  PERFORM pg_advisory_xact_lock(721624);
  IF EXISTS(SELECT 1 FROM pondroot_network.inquiry_windows
    WHERE client_hash=client_key AND route=route_key AND window_start=window_at AND calls>=5) THEN RETURN false; END IF;
  INSERT INTO pondroot_network.inquiry_windows(client_hash,route,window_start,calls)
  VALUES(client_key,route_key,window_at,1)
  ON CONFLICT(client_hash,route,window_start) DO UPDATE SET calls=pondroot_network.inquiry_windows.calls+1;
  RETURN true;
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_network.cleanup_inquiry_windows()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE removed integer;
BEGIN
  DELETE FROM pondroot_network.inquiry_windows WHERE window_start<now()-interval '2 days';
  GET DIAGNOSTICS removed=ROW_COUNT;
  RETURN removed;
END $fn$;

REVOKE ALL ON TABLE pondroot_network.inquiry_windows FROM PUBLIC;
-- Explicitly remove grants inherited from schema-owner default privileges.
REVOKE ALL ON TABLE pondroot_network.inquiry_windows FROM pondroot_network_intake,pondroot_network_app,pondroot_network_cleanup;
REVOKE ALL ON FUNCTION pondroot_network.throttle_inquiry(text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION pondroot_network.cleanup_inquiry_windows() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_network.throttle_inquiry(text,text) TO pondroot_network_intake;
GRANT EXECUTE ON FUNCTION pondroot_network.cleanup_inquiry_windows() TO pondroot_network_cleanup;
