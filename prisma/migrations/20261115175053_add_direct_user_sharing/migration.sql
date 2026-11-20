-- AlterTable
ALTER TABLE "Share" ADD COLUMN     "recipientId" TEXT;

-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "notifyShares" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Share_recipientId_idx" ON "Share"("recipientId");

-- CreateIndex
CREATE INDEX "Share_recipientId_createdAt_idx" ON "Share"("recipientId", "createdAt");

-- CreateIndex
CREATE INDEX "Share_familyId_idx" ON "Share"("familyId");

-- AddForeignKey
ALTER TABLE "Share" ADD CONSTRAINT "Share_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
