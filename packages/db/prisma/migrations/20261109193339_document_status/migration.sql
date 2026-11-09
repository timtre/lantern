-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('pending', 'processing', 'ready', 'failed');

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "error" TEXT,
ADD COLUMN     "status" "DocumentStatus" NOT NULL DEFAULT 'pending',
ADD COLUMN     "storageKey" TEXT;

-- Documents that existed before this migration are already ingested.
UPDATE "Document" SET "status" = 'ready';
