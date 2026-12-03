-- Apply after ai-budget.sql as the schema owner. The app role remains table-blind.
CREATE TABLE IF NOT EXISTS pondroot_ai.client_windows (
  client_hash text NOT NULL,
  window_start timestamptz NOT NULL,
  calls integer NOT NULL DEFAULT 0,
  PRIMARY KEY (client_hash, window_start)
);

CREATE OR REPLACE FUNCTION pondroot_ai.reserve_client(request_id uuid, client_key text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE window_at timestamptz := date_trunc('hour', now());
BEGIN
  PERFORM pg_advisory_xact_lock(721623);
  IF client_key IS NULL OR length(client_key) <> 64 THEN RETURN 'invalid_client'; END IF;
  IF EXISTS (
    SELECT 1 FROM pondroot_ai.client_windows
    WHERE client_windows.client_hash=client_key
      AND window_start=window_at AND calls>=5
  ) THEN RETURN 'client_limit'; END IF;
  IF NOT pondroot_ai.reserve(request_id) THEN RETURN 'global_limit'; END IF;
  INSERT INTO pondroot_ai.client_windows(client_hash,window_start,calls)
  VALUES(client_key,window_at,1)
  ON CONFLICT(client_hash,window_start) DO UPDATE SET calls=pondroot_ai.client_windows.calls+1;
  RETURN 'ok';
END $fn$;

CREATE OR REPLACE FUNCTION pondroot_ai.cleanup() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE removed integer;
BEGIN
  DELETE FROM pondroot_ai.reservations WHERE reserved_at<now()-interval '89 days';
  GET DIAGNOSTICS removed=ROW_COUNT;
  DELETE FROM pondroot_ai.periods WHERE day<(now() AT TIME ZONE 'UTC')::date-89;
  DELETE FROM pondroot_ai.client_windows WHERE window_start<now()-interval '2 days';
  RETURN removed;
END $fn$;

REVOKE ALL ON TABLE pondroot_ai.client_windows FROM PUBLIC;
-- Production default privileges may grant SELECT to the runtime role on new tables.
REVOKE ALL ON TABLE pondroot_ai.client_windows FROM pondroot_ai_app;
REVOKE ALL ON FUNCTION pondroot_ai.reserve_client(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION pondroot_ai.reserve_client(uuid,text) TO pondroot_ai_app;
