import { Prisma } from '@common/prisma'

export function lockWorkspaceIcon(workspaceId: string): Prisma.Sql {
  return Prisma.sql`SELECT "icon_file_id" AS "iconFileId" FROM "workspaces" WHERE "id" = ${workspaceId}::uuid FOR UPDATE`
}
