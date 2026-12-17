-- Additive: label each project photo Before / After / During construction / Other.
-- Existing photos become OTHER; nothing is dropped or rewritten.

-- CreateEnum
CREATE TYPE "PhotoCategory" AS ENUM ('BEFORE', 'AFTER', 'DURING', 'OTHER');

-- AlterTable
ALTER TABLE "ProjectPhoto" ADD COLUMN     "category" "PhotoCategory" NOT NULL DEFAULT 'OTHER';