import { Prisma } from '@common/prisma'

export function lockMembershipsOfUser(userId: string): Prisma.Sql {
  return Prisma.sql`SELECT "workspace_id" AS "workspaceId", "role" FROM "memberships" WHERE "user_id" = ${userId}::uuid ORDER BY "workspace_id" FOR UPDATE`
}
