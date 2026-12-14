ALTER TABLE "PlayerProfile" ADD COLUMN "executionWindow" TIMESTAMP(3),
  ADD COLUMN "executionCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Challenge" ADD COLUMN "inputFormat" TEXT;
ALTER TABLE "TestCase" ADD COLUMN "stdin" TEXT;
