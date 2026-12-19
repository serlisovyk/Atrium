import { Prisma } from '@common/prisma'

export function deleteTimers(timerIds: readonly string[]): Prisma.Sql {
  return Prisma.sql`
    DELETE FROM task_timers
    WHERE id = ANY(${[...timerIds]}::uuid[])
    RETURNING id`
}
