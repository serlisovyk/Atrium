import { Prisma } from '@common/prisma'

export function lockProject(projectId: string): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "projects" WHERE "id" = ${projectId}::uuid FOR UPDATE`
}
