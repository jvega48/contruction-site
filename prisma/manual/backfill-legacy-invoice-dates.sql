-- OPTIONAL, owner-approved, run ONCE after 20261215000000_invoicing.
--
-- Why: that migration adds Invoice."invoiceDate" with DEFAULT now(), so every
-- invoice that existed before the migration gets the migration day as its
-- invoice date. This sets those invoices' date to the (Los Angeles) calendar
-- day they were created, stored at 12:00 UTC like every other invoice date.
--
-- Touches only "invoiceDate" of invoices created before the invoicing
-- migration started. Amounts, status, payments and audit records are not
-- touched. Run inside a transaction, check the count, then COMMIT.
--
--   BEGIN;
--   \i prisma/manual/backfill-legacy-invoice-dates.sql
--   -- expect "UPDATE <number of pre-existing invoices>"
--   COMMIT;   -- or ROLLBACK;

UPDATE "Invoice"
SET "invoiceDate" =
      ((("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'America/Los_Angeles')::date
        + INTERVAL '12 hours')
WHERE "createdAt" < (
        SELECT started_at FROM "_prisma_migrations"
        WHERE migration_name = '20261215000000_invoicing'
          AND finished_at IS NOT NULL
      );
