-- AlterEnum
ALTER TYPE "FileStatus" ADD VALUE 'DELETING';

-- AlterTable
ALTER TABLE "File" ADD COLUMN     "deletionStartedAt" TIMESTAMP(3);
