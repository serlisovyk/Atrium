-- CreateTable
CREATE TABLE "task_watchers" (
    "task_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "unwatched_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_watchers_pkey" PRIMARY KEY ("task_id","user_id")
);

-- CreateIndex
CREATE INDEX "task_watchers_user_id_idx" ON "task_watchers"("user_id");

-- AddForeignKey
ALTER TABLE "task_watchers" ADD CONSTRAINT "task_watchers_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_watchers" ADD CONSTRAINT "task_watchers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill
-- The people who heard about a task before watchers existed (its creator, its assignee, the authors of its comments) watch it
-- from the start, if they can still open it.
INSERT INTO "task_watchers" ("task_id", "user_id")
SELECT DISTINCT "candidates"."task_id", "candidates"."user_id"
FROM (
    SELECT "id" AS "task_id", "creator_id" AS "user_id" FROM "tasks"
    UNION
    SELECT "id", "assignee_id" FROM "tasks" WHERE "assignee_id" IS NOT NULL
    UNION
    SELECT "task_id", "author_id" FROM "task_comments"
) AS "candidates"
JOIN "tasks" ON "tasks"."id" = "candidates"."task_id"
JOIN "projects" ON "projects"."id" = "tasks"."project_id"
JOIN "memberships"
    ON "memberships"."user_id" = "candidates"."user_id"
    AND "memberships"."workspace_id" = "projects"."workspace_id"
WHERE "memberships"."role" <> 'guest'
    OR EXISTS (
        SELECT 1 FROM "project_guests"
        WHERE "project_guests"."membership_id" = "memberships"."id"
            AND "project_guests"."project_id" = "projects"."id"
    );
