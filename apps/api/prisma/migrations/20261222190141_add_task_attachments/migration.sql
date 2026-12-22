-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "task_event_type" ADD VALUE 'attachment_added';
ALTER TYPE "task_event_type" ADD VALUE 'attachment_removed';

-- AlterTable
ALTER TABLE "files" ADD COLUMN     "attached_at" TIMESTAMPTZ(3),
ADD COLUMN     "preview_key" TEXT;

-- CreateTable
CREATE TABLE "task_attachments" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "file_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "task_attachments_file_id_key" ON "task_attachments"("file_id");

-- CreateIndex
CREATE INDEX "task_attachments_task_id_created_at_id_idx" ON "task_attachments"("task_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "files_purpose_released_at_idx" ON "files"("purpose", "released_at");

-- AddForeignKey
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_attachments" ADD CONSTRAINT "task_attachments_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE ON UPDATE CASCADE;
