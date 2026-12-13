import { TASK_LINK_TYPE } from '@atrium/shared'
import { Prisma } from '@common/prisma'

export function selectBlocksPath(fromTaskId: string, toTaskId: string): Prisma.Sql {
  const { BLOCKS } = TASK_LINK_TYPE

  return Prisma.sql`
    WITH RECURSIVE reachable (task_id) AS (
      SELECT link.to_task_id
      FROM task_links link
      WHERE link.type = ${BLOCKS}::task_link_type
        AND link.from_task_id = ${fromTaskId}::uuid
      UNION
      SELECT link.to_task_id
      FROM task_links link
      JOIN reachable ON reachable.task_id = link.from_task_id
      WHERE link.type = ${BLOCKS}::task_link_type
    )
    SELECT EXISTS (
      SELECT 1 FROM reachable WHERE reachable.task_id = ${toTaskId}::uuid
    ) AS "isReachable"
  `
}
