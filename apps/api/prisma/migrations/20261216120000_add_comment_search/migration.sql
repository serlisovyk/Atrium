-- Full-text search over the comments of tasks (decision `postgres-full-text-search`).

-- AlterTable
ALTER TABLE "task_comments" ADD COLUMN     "search" tsvector GENERATED ALWAYS AS (
  to_tsvector('simple', "body")
) STORED;

-- CreateIndex
CREATE INDEX "task_comments_search_idx" ON "task_comments" USING GIN ("search");
