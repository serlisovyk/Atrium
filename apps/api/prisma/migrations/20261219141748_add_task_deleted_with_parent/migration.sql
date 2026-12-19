-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "deleted_with_parent" BOOLEAN NOT NULL DEFAULT false;

UPDATE "tasks" AS "subtask"
SET "deleted_with_parent" = true
FROM "tasks" AS "parent"
WHERE "subtask"."parent_id" = "parent"."id"
  AND "subtask"."deleted_at" IS NOT NULL
  AND "subtask"."deleted_at" = "parent"."deleted_at";
