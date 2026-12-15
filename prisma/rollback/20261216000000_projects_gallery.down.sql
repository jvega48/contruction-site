-- Manual rollback for migration 20261216000000_projects_gallery.
-- NOT run automatically. Review first: it removes project photos records and
-- the gallery fields (any data in them is lost). The photo files themselves
-- stay in storage under projects/. Take a backup before running.
--
-- It cannot restore NOT NULL on "Project"."clientId" if any project was
-- saved without a customer; that statement is left commented out.

BEGIN;
ALTER TABLE "ProjectPhoto" DROP CONSTRAINT IF EXISTS "ProjectPhoto_uploadedById_fkey";
ALTER TABLE "ProjectPhoto" DROP CONSTRAINT IF EXISTS "ProjectPhoto_projectId_fkey";
ALTER TABLE "Project" DROP CONSTRAINT IF EXISTS "Project_updatedById_fkey";
ALTER TABLE "Project" DROP CONSTRAINT IF EXISTS "Project_createdById_fkey";
DROP INDEX IF EXISTS "Invoice_revisionOfId_idx";
DROP INDEX IF EXISTS "Invoice_dueDate_idx";
DROP INDEX IF EXISTS "Invoice_projectId_idx";
DROP INDEX IF EXISTS "Project_clientId_idx";
DROP INDEX IF EXISTS "Project_galleryStatus_idx";
DROP INDEX IF EXISTS "Project_slug_key";
DROP TABLE IF EXISTS "ProjectPhoto";
ALTER TABLE "Project"
  DROP COLUMN IF EXISTS "archivedAt",
  DROP COLUMN IF EXISTS "category",
  DROP COLUMN IF EXISTS "completionDate",
  DROP COLUMN IF EXISTS "createdById",
  DROP COLUMN IF EXISTS "galleryStatus",
  DROP COLUMN IF EXISTS "internalNotes",
  DROP COLUMN IF EXISTS "location",
  DROP COLUMN IF EXISTS "materialsUsed",
  DROP COLUMN IF EXISTS "publishedAt",
  DROP COLUMN IF EXISTS "reference",
  DROP COLUMN IF EXISTS "scopeOfWork",
  DROP COLUMN IF EXISTS "slug",
  DROP COLUMN IF EXISTS "summary",
  DROP COLUMN IF EXISTS "updatedById";
ALTER TABLE "Project" ALTER COLUMN "budget" DROP DEFAULT;
-- ALTER TABLE "Project" ALTER COLUMN "clientId" SET NOT NULL;
DROP TYPE IF EXISTS "GalleryStatus";
DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261216000000_projects_gallery';
COMMIT;
