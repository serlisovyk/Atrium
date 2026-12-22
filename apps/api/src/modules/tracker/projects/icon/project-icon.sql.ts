import { Prisma } from '@common/prisma'

export function lockProjectIcon(projectId: string): Prisma.Sql {
  return Prisma.sql`SELECT "icon_file_id" AS "iconFileId" FROM "projects" WHERE "id" = ${projectId}::uuid FOR UPDATE`
}
