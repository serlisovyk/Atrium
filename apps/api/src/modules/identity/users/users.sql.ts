import { Prisma } from '@common/prisma'

export function lockUserAvatar(userId: string): Prisma.Sql {
  return Prisma.sql`SELECT "avatar_file_id" AS "avatarFileId" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`
}

export function lockUserRow(userId: string): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR NO KEY UPDATE`
}
