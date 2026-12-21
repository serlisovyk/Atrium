import { Prisma } from '@common/prisma'

export function markDueSoonReminded(ids: readonly string[], day: Date): Prisma.Sql {
  return Prisma.sql`
    UPDATE tasks
    SET due_soon_reminded_for = due_date
    WHERE id = ANY(${[...ids]}::uuid[])
      AND due_date = ${day}::date`
}

export function markOverdueReminded(
  ids: readonly string[],
  today: Date,
): Prisma.Sql {
  return Prisma.sql`
    UPDATE tasks
    SET overdue_reminded_for = due_date
    WHERE id = ANY(${[...ids]}::uuid[])
      AND due_date < ${today}::date`
}
