-- Prototipo descartable, no ejecutar en producción.
BEGIN;
CREATE SCHEMA epa_cuit_demo;
REVOKE ALL ON SCHEMA epa_cuit_demo FROM PUBLIC;
CREATE FUNCTION epa_cuit_demo.valid_cuit(value text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = pg_catalog AS $$
DECLARE
  weights integer[] := ARRAY[5,4,3,2,7,6,5,4,3,2];
  total integer := 0;
  i integer;
BEGIN
  IF value IS NULL OR length(value) <> 11 OR value !~ '^[0-9]{11}$' THEN
    RETURN false;
  END IF;
  IF value = repeat(left(value,1),11) THEN RETURN false; END IF;
  FOR i IN 1..10 LOOP
    total := total + weights[i] * substr(value,i,1)::integer;
  END LOOP;
  RETURN (11 - total % 11) % 11 = right(value,1)::integer;
END;
$$;
REVOKE ALL ON FUNCTION epa_cuit_demo.valid_cuit(text) FROM PUBLIC;
CREATE TABLE epa_cuit_demo.identity (
 issuer text NOT NULL CHECK (epa_cuit_demo.valid_cuit(issuer)),
 document_type text NOT NULL CHECK (document_type ~ '^[A-Z0-9]{1,12}$'),
 point integer NOT NULL CHECK (point BETWEEN 1 AND 99999),
 document_number integer NOT NULL CHECK (document_number BETWEEN 1 AND 99999999),
 UNIQUE (issuer,document_type,point,document_number)
);
ALTER TABLE epa_cuit_demo.identity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON epa_cuit_demo.identity FROM PUBLIC;
DO $$
DECLARE
 prefix text := '2099999998';
 good text;
 n integer;
 bad text;
BEGIN
 -- Synthetic fixtures; not verified fiscal identities.
 SELECT prefix || g::text INTO STRICT good FROM generate_series(0,9) g
 WHERE epa_cuit_demo.valid_cuit(prefix || g::text);
 INSERT INTO epa_cuit_demo.identity VALUES (good,'FA',1,123);
 FOREACH bad IN ARRAY ARRAY[NULL::text,'','00000000000','11111111111',prefix,
   good || '0', ' ' || good, left(good,2)||'-'||substr(good,3,8)||'-'||right(good,1),
   prefix || ((right(good,1)::integer+1)%10)::text] LOOP
   IF epa_cuit_demo.valid_cuit(bad) IS DISTINCT FROM false THEN
     RAISE EXCEPTION 'Invalid CUIT accepted';
   END IF;
   BEGIN
     INSERT INTO epa_cuit_demo.identity VALUES (bad,'FA',1,124);
     RAISE EXCEPTION 'Invalid identity inserted';
   EXCEPTION WHEN check_violation OR not_null_violation THEN NULL;
   END;
 END LOOP;
 BEGIN
   INSERT INTO epa_cuit_demo.identity VALUES (good,'FA',1,123);
   RAISE EXCEPTION 'Duplicate accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 SELECT count(*) INTO n FROM epa_cuit_demo.identity;
 IF n <> 1 THEN RAISE EXCEPTION 'Unexpected row count'; END IF;
END $$;
ROLLBACK;
-- Canonical digits only at storage boundary. Normalize formatted input in authorized
-- endpoint before insertion. No connection to production tables or fiscal registry.
