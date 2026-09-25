-- V009: Bring pre-migration-tracking databases in line with the V001 usuarios schema.
-- These nullable columns are additive and preserve all existing users.
BEGIN;

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS token_recuperacion VARCHAR(255),
  ADD COLUMN IF NOT EXISTS token_exp TIMESTAMPTZ;

COMMIT;
