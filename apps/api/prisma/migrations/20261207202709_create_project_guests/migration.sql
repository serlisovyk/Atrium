-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "audit_event_type" ADD VALUE 'project_guest_added';
ALTER TYPE "audit_event_type" ADD VALUE 'project_guest_removed';

-- CreateTable
CREATE TABLE "project_guests" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "membership_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_guests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_guests_membership_id_idx" ON "project_guests"("membership_id");

-- CreateIndex
CREATE UNIQUE INDEX "project_guests_project_id_membership_id_key" ON "project_guests"("project_id", "membership_id");

-- AddForeignKey
ALTER TABLE "project_guests" ADD CONSTRAINT "project_guests_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_guests" ADD CONSTRAINT "project_guests_membership_id_fkey" FOREIGN KEY ("membership_id") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;
