/*
  Warnings:

  - A unique constraint covering the columns `[supabaseAuthId]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "supabaseAuthId" UUID;

-- AlterTable
ALTER TABLE "UserSettings" ALTER COLUMN "storageProvider" SET DEFAULT 'GOOGLE_DRIVE';

-- CreateIndex
CREATE UNIQUE INDEX "User_supabaseAuthId_key" ON "User"("supabaseAuthId");
