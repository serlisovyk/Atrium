import { Prisma } from '@common/prisma'
import type { NotificationCollapse } from './notifications.types'

function toCollapseValues(change: NotificationCollapse): Prisma.Sql {
  const { id, actorId, data } = change

  return Prisma.sql`(${id}::uuid, ${actorId ?? null}::uuid, ${JSON.stringify(data)}::jsonb)`
}

export function collapseUnreadNotifications(
  changes: readonly NotificationCollapse[],
  createdAt: Date,
): Prisma.Sql {
  const values = Prisma.join(changes.map(toCollapseValues))

  return Prisma.sql`
    UPDATE notifications
    SET actor_id = COALESCE(collapsed.actor_id, notifications.actor_id),
        data = collapsed.data,
        created_at = ${createdAt}::timestamptz
    FROM (VALUES ${values}) AS collapsed(id, actor_id, data)
    WHERE notifications.id = collapsed.id
      AND notifications.read_at IS NULL
    RETURNING notifications.id`
}
