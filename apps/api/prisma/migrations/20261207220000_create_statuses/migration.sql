-- CreateEnum
CREATE TYPE "status_category" AS ENUM ('backlog', 'unstarted', 'started', 'done', 'canceled');

-- CreateEnum
CREATE TYPE "status_color" AS ENUM ('gray', 'blue', 'green', 'yellow', 'orange', 'red', 'purple', 'pink');

-- CreateTable
CREATE TABLE "statuses" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "color" "status_color" NOT NULL,
    "category" "status_category" NOT NULL,
    "rank" TEXT COLLATE "C" NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "statuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "statuses_project_id_rank_idx" ON "statuses"("project_id", "rank");

-- AddForeignKey
ALTER TABLE "statuses" ADD CONSTRAINT "statuses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: the default set for every project that already exists
INSERT INTO "statuses" ("id", "project_id", "name", "color", "category", "rank")
SELECT gen_random_uuid(), "projects"."id", "defaults"."name", "defaults"."color"::"status_color", "defaults"."category"::"status_category", "defaults"."rank"
FROM "projects"
CROSS JOIN (
    VALUES
        ('Backlog', 'gray', 'backlog', '8'),
        ('To do', 'blue', 'unstarted', 'H'),
        ('In progress', 'yellow', 'started', 'Q'),
        ('Review', 'purple', 'started', 'Z'),
        ('Done', 'green', 'done', 'i'),
        ('Canceled', 'red', 'canceled', 'r')
) AS "defaults" ("name", "color", "category", "rank");
