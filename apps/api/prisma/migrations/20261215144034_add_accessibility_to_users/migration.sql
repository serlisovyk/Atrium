-- CreateEnum
CREATE TYPE "text_size" AS ENUM ('standard', 'large', 'xlarge');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "high_contrast" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reduce_motion" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "text_size" "text_size" NOT NULL DEFAULT 'standard',
ADD COLUMN     "underline_links" BOOLEAN NOT NULL DEFAULT false;
