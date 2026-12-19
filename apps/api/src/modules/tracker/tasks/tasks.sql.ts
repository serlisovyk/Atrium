import { Prisma } from '@common/prisma'
import { toRankValues, type RankedId } from '@shared/sql'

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
