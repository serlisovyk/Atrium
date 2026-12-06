-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "audit_event_type" ADD VALUE 'workspace_created';
ALTER TYPE "audit_event_type" ADD VALUE 'workspace_renamed';
ALTER TYPE "audit_event_type" ADD VALUE 'workspace_slug_changed';
ALTER TYPE "audit_event_type" ADD VALUE 'workspace_deleted';
ALTER TYPE "audit_event_type" ADD VALUE 'ownership_transferred';
ALTER TYPE "audit_event_type" ADD VALUE 'invite_created';
ALTER TYPE "audit_event_type" ADD VALUE 'invite_revoked';
ALTER TYPE "audit_event_type" ADD VALUE 'invite_used';
ALTER TYPE "audit_event_type" ADD VALUE 'member_role_changed';
ALTER TYPE "audit_event_type" ADD VALUE 'member_removed';
ALTER TYPE "audit_event_type" ADD VALUE 'member_left';

-- AlterTable
ALTER TABLE "audit_events" ADD COLUMN     "details" JSONB,
ALTER COLUMN "target_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "audit_events_workspace_id_created_at_id_idx" ON "audit_events"("workspace_id", "created_at" DESC, "id" DESC);
