ALTER TABLE "Challenge" ADD COLUMN "missingToken" TEXT;
ALTER TABLE "TestCase" ADD COLUMN "position" INTEGER;
CREATE UNIQUE INDEX "TestCase_languageId_levelNumber_position_key"
  ON "TestCase"("languageId", "levelNumber", "position");
