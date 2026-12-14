ALTER TABLE "ExperienceHistory" ADD COLUMN "submissionId" UUID;
ALTER TABLE "ExperienceHistory" ADD CONSTRAINT "ExperienceHistory_submissionId_fkey"
    FOREIGN KEY ("submissionId") REFERENCES "ChallengeSubmission"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "ExperienceHistory_submissionId_idx" ON "ExperienceHistory"("submissionId");
CREATE INDEX "ChallengeSubmission_userId_createdAt_idx" ON "ChallengeSubmission"("userId", "createdAt");
