-- PROTOTIPO AISLADO. No ejecutar en producción.
-- No conectado a public.facturas: falta verificar esquema y migrar identidades históricas.
-- Ejecutar únicamente en una base descartable; las pruebas terminan con ROLLBACK.
BEGIN;
CREATE SCHEMA epa_duplicate_demo;
REVOKE ALL ON SCHEMA epa_duplicate_demo FROM PUBLIC;
CREATE TABLE epa_duplicate_demo.invoice_identity (
  issuer text NOT NULL CHECK (issuer ~ '^[0-9]{11}$'),
  document_type text NOT NULL CHECK (document_type ~ '^[A-Z0-9]{1,12}$'),
  point integer NOT NULL CHECK (point BETWEEN 1 AND 99999),
  document_number integer NOT NULL CHECK (document_number BETWEEN 1 AND 99999999),
  CONSTRAINT invoice_identity_unique UNIQUE (issuer, document_type, point, document_number)
);
ALTER TABLE epa_duplicate_demo.invoice_identity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON epa_duplicate_demo.invoice_identity FROM PUBLIC;
-- Sin políticas de acceso: denegado por defecto para usuarios no propietarios.
-- La futura operación de registro debe insertar identidad y factura en la misma
-- transacción, mediante un endpoint autorizado; nunca reservar por separado.
-- El tipo debe mapearse a un catálogo único antes de insertar; no aceptar alias.
-- La validación del dígito CUIT sigue pendiente en esta capa.
DO $$
BEGIN
  INSERT INTO epa_duplicate_demo.invoice_identity VALUES ('00000000001','FA',1,123);
  BEGIN
    INSERT INTO epa_duplicate_demo.invoice_identity VALUES ('00000000001','FA',00001,00000123);
    RAISE EXCEPTION 'No se detectó duplicado';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO epa_duplicate_demo.invoice_identity VALUES
    ('00000000001','FB',1,123),
    ('00000000001','FA',2,123),
    ('00000000001','FA',1,124),
    ('00000000002','FA',1,123);
  BEGIN
    INSERT INTO epa_duplicate_demo.invoice_identity VALUES ('00000000001','FA',0,123);
    RAISE EXCEPTION 'Punto inválido aceptado';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO epa_duplicate_demo.invoice_identity VALUES (NULL,'FA',1,123);
    RAISE EXCEPTION 'CUIT nulo aceptado';
  EXCEPTION WHEN not_null_violation THEN NULL;
  END;
  IF (SELECT count(*) FROM epa_duplicate_demo.invoice_identity) <> 5 THEN
    RAISE EXCEPTION 'Cantidad inesperada';
  END IF;
END $$;
ROLLBACK;
-- Pendiente: prueba con dos conexiones concurrentes y verificación de permisos
-- con roles reales de una instancia Supabase descartable.
