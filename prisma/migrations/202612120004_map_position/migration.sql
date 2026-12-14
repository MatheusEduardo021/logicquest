ALTER TABLE "UserLanguageProgress"
  ADD COLUMN "viewedLevelNumber" INTEGER,
  ADD COLUMN "viewedAt" TIMESTAMP(3),
  ADD CONSTRAINT "UserLanguageProgress_viewedLevelNumber_fkey"
    FOREIGN KEY ("viewedLevelNumber") REFERENCES "Level"("number")
    ON DELETE SET NULL ON UPDATE CASCADE;
