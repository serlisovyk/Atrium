-- AlterTable
ALTER TABLE "users" ADD COLUMN     "last_workspace_id" UUID;

-- CreateIndex
CREATE INDEX "users_last_workspace_id_idx" ON "users"("last_workspace_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_last_workspace_id_fkey" FOREIGN KEY ("last_workspace_id") REFERENCES "workspaces"("id") ON DELETE SET NULL ON UPDATE CASCADE;

