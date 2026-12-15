-- Full-text and trigram search over tasks and projects (decision `postgres-full-text-search`).
-- The `simple` configuration has no stemming and no dictionary, so it treats Ukrainian and English alike.

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "search" tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('simple', "title"), 'A') || setweight(to_tsvector('simple', "description"), 'B')
) STORED;

-- CreateIndex
CREATE INDEX "tasks_search_idx" ON "tasks" USING GIN ("search");

-- CreateIndex
CREATE INDEX "tasks_title_trgm_idx" ON "tasks" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "projects_name_trgm_idx" ON "projects" USING GIN ("name" gin_trgm_ops);
