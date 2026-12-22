import { Prisma } from '@common/prisma'

export function lockFile(fileId: string): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "files" WHERE "id" = ${fileId}::uuid FOR UPDATE`
}
