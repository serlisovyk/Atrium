import { Prisma } from '@common/prisma'

export function lockWorkspaceIcon(workspaceId: string): Prisma.Sql {
  return Prisma.sql`SELECT "icon_file_id" AS "iconFileId" FROM "workspaces" WHERE "id" = ${workspaceId}::uuid FOR UPDATE`
}

export function lockWorkspaceRows(workspaceIds: readonly string[]): Prisma.Sql {
  return Prisma.sql`SELECT "id", "name", "slug" FROM "workspaces" WHERE "id" = ANY(${workspaceIds}::uuid[]) ORDER BY "id" FOR UPDATE`
}
