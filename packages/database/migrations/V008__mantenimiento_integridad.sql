-- V008: Prevent maintenance records from referencing a plan owned by another vehicle.
-- Existing data is validated before the trigger is installed; no records are changed.
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM mantenimientos AS mantenimiento
    JOIN planes_mantenimiento AS plan ON plan.id = mantenimiento.plan_id
    WHERE mantenimiento.vehiculo_id <> plan.vehiculo_id
  ) THEN
    RAISE EXCEPTION 'Cannot install maintenance integrity trigger: existing maintenance-plan vehicle mismatches were found';
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION validar_vehiculo_plan_mantenimiento()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  plan_vehiculo_id BIGINT;
BEGIN
  SELECT vehiculo_id INTO plan_vehiculo_id
  FROM planes_mantenimiento
  WHERE id = NEW.plan_id;

  IF plan_vehiculo_id IS NULL THEN
    RAISE EXCEPTION 'Maintenance plan % does not exist', NEW.plan_id USING ERRCODE = '23503';
  END IF;
  IF plan_vehiculo_id <> NEW.vehiculo_id THEN
    RAISE EXCEPTION 'Maintenance plan % belongs to vehicle %, not vehicle %', NEW.plan_id, plan_vehiculo_id, NEW.vehiculo_id
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END
$$;

DROP TRIGGER IF EXISTS trg_validar_vehiculo_plan_mantenimiento ON mantenimientos;
CREATE TRIGGER trg_validar_vehiculo_plan_mantenimiento
  BEFORE INSERT OR UPDATE OF plan_id, vehiculo_id ON mantenimientos
  FOR EACH ROW EXECUTE FUNCTION validar_vehiculo_plan_mantenimiento();

COMMIT;
