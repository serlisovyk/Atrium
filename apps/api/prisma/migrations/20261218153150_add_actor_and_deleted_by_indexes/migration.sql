-- CreateIndex
CREATE INDEX "notifications_actor_id_idx" ON "notifications"("actor_id");

-- CreateIndex
CREATE INDEX "tasks_deleted_by_id_idx" ON "tasks"("deleted_by_id");
