-- CreateEnum
CREATE TYPE "task_link_type" AS ENUM ('blocks', 'relates', 'duplicates');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "task_event_type" ADD VALUE 'link_added';
ALTER TYPE "task_event_type" ADD VALUE 'link_removed';

-- CreateTable
CREATE TABLE "task_links" (
    "id" UUID NOT NULL,
    "from_task_id" UUID NOT NULL,
    "to_task_id" UUID NOT NULL,
    "type" "task_link_type" NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_links_to_task_id_idx" ON "task_links"("to_task_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_links_from_task_id_to_task_id_type_key" ON "task_links"("from_task_id", "to_task_id", "type");

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_from_task_id_fkey" FOREIGN KEY ("from_task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_to_task_id_fkey" FOREIGN KEY ("to_task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheck
ALTER TABLE "task_links" ADD CONSTRAINT "task_links_distinct_tasks_check" CHECK ("from_task_id" <> "to_task_id");
