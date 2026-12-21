-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "notification_type" ADD VALUE 'task_due_soon';
ALTER TYPE "notification_type" ADD VALUE 'task_overdue';

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "due_soon_reminded_for" DATE,
ADD COLUMN     "overdue_reminded_for" DATE;

-- CreateIndex
CREATE INDEX "tasks_due_date_idx" ON "tasks"("due_date");
