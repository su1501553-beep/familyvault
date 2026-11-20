/*
  Warnings:

  - You are about to drop the column `expiresAt` on the `Account` table. All the data in the column will be lost.
  - You are about to drop the column `refreshToken` on the `Account` table. All the data in the column will be lost.
  - Made the column `accessToken` on table `Account` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "StorageProvider" AS ENUM ('SUPABASE', 'GOOGLE_DRIVE');

-- AlterTable
ALTER TABLE "Account" DROP COLUMN "expiresAt",
DROP COLUMN "refreshToken",
ALTER COLUMN "accessToken" SET NOT NULL;

-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "storageProvider" "StorageProvider" NOT NULL DEFAULT 'SUPABASE';
