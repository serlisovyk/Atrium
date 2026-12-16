-- CreateTable
CREATE TABLE "saved_items" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "task_id" UUID,
    "project_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saved_items_user_id_created_at_id_idx" ON "saved_items"("user_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "saved_items_task_id_idx" ON "saved_items"("task_id");

-- CreateIndex
CREATE INDEX "saved_items_project_id_idx" ON "saved_items"("project_id");

-- CreateIndex
CREATE UNIQUE INDEX "saved_items_user_id_task_id_key" ON "saved_items"("user_id", "task_id");

-- CreateIndex
CREATE UNIQUE INDEX "saved_items_user_id_project_id_key" ON "saved_items"("user_id", "project_id");

-- AddForeignKey
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheck
-- Exactly one object is set. Prisma has no syntax for a CHECK constraint.
ALTER TABLE "saved_items" ADD CONSTRAINT "saved_items_one_object_check" CHECK (num_nonnulls("task_id", "project_id") = 1);
