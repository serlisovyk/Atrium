-- CreateEnum
CREATE TYPE "language" AS ENUM ('uk', 'en');

-- CreateEnum
CREATE TYPE "theme" AS ENUM ('system', 'light', 'dark');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "language" "language" NOT NULL DEFAULT 'uk',
ADD COLUMN     "theme" "theme" NOT NULL DEFAULT 'system';
