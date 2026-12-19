import { Prisma } from '@common/prisma'
import { toRankValues, type RankedId } from '@shared/sql'

export function updateStatusRanks(
  projectId: string,
  renumbered: readonly RankedId[],
): Prisma.Sql {
  return Prisma.sql`
    UPDATE statuses
    SET rank = renumbered.rank
    FROM ${toRankValues(renumbered)}
    WHERE statuses.id = renumbered.id
      AND statuses.project_id = ${projectId}::uuid`
}
