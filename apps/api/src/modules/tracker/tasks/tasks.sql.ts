import { Prisma } from '@common/prisma'
import { toRankValues, type RankedId } from '@shared/sql'

export function lockActiveTask(projectId: string, number: number): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "tasks" WHERE "project_id" = ${projectId}::uuid AND "number" = ${number} AND "deleted_at" IS NULL FOR NO KEY UPDATE`
}

export function updateTaskRanks(
  projectId: string,
  renumbered: readonly RankedId[],
): Prisma.Sql {
  return Prisma.sql`
    UPDATE tasks
    SET rank = renumbered.rank
    FROM ${toRankValues(renumbered)}
    WHERE tasks.id = renumbered.id
      AND tasks.project_id = ${projectId}::uuid
      AND tasks.deleted_at IS NULL`
}
