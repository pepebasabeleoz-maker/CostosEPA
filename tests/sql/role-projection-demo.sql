-- Synthetic fixture only. Run as postgres in disposable database.
BEGIN;
CREATE ROLE epa_demo_kitchen NOLOGIN;
CREATE ROLE epa_demo_manager NOLOGIN;
CREATE SCHEMA epa_role_demo;
REVOKE ALL ON SCHEMA epa_role_demo FROM PUBLIC;
GRANT USAGE ON SCHEMA epa_role_demo TO epa_demo_kitchen, epa_demo_manager;
CREATE TABLE epa_role_demo.ingredients (
 id integer PRIMARY KEY, name text NOT NULL, stock numeric NOT NULL,
 purchase_cost numeric NOT NULL CHECK (purchase_cost >= 0)
);
INSERT INTO epa_role_demo.ingredients VALUES (1,'Harina 000',10,100),(2,'Harina 0000',20,200);
REVOKE ALL ON epa_role_demo.ingredients FROM PUBLIC;
ALTER TABLE epa_role_demo.ingredients ENABLE ROW LEVEL SECURITY;
CREATE POLICY kitchen_read ON epa_role_demo.ingredients FOR SELECT TO epa_demo_kitchen USING (true);
CREATE POLICY manager_all ON epa_role_demo.ingredients TO epa_demo_manager USING (true) WITH CHECK (true);
GRANT SELECT(id,name,stock) ON epa_role_demo.ingredients TO epa_demo_kitchen;
GRANT SELECT,INSERT,UPDATE,DELETE ON epa_role_demo.ingredients TO epa_demo_manager;
CREATE VIEW epa_role_demo.physical_stock WITH (security_invoker=true) AS
 SELECT id,name,stock FROM epa_role_demo.ingredients;
GRANT SELECT ON epa_role_demo.physical_stock TO epa_demo_kitchen,epa_demo_manager;
SET LOCAL ROLE epa_demo_kitchen;
DO $$
BEGIN
 IF (SELECT count(*) FROM epa_role_demo.physical_stock) <> 2 THEN RAISE EXCEPTION 'physical projection failed'; END IF;
 BEGIN
  PERFORM purchase_cost FROM epa_role_demo.ingredients;
  RAISE EXCEPTION 'economic column leaked';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  PERFORM * FROM epa_role_demo.ingredients;
  RAISE EXCEPTION 'wildcard leaked';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
  UPDATE epa_role_demo.ingredients SET purchase_cost=0 WHERE id=1;
  RAISE EXCEPTION 'economic write allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END $$;
RESET ROLE;
SET LOCAL ROLE epa_demo_manager;
DO $$
BEGIN
 IF (SELECT sum(purchase_cost) FROM epa_role_demo.ingredients) <> 300 THEN RAISE EXCEPTION 'manager access failed'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
-- Not a production migration: Supabase authenticated JWT role mapping and
-- stock movement writes must be tested separately.
