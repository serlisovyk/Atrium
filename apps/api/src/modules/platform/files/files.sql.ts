import { Prisma } from '@common/prisma'

export function lockFiles(fileIds: string[]): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "files" WHERE "id" = ANY(${fileIds}::uuid[]) ORDER BY "id" FOR UPDATE`
}

export function lockFile(fileId: string): Prisma.Sql {
  return Prisma.sql`SELECT "id" FROM "files" WHERE "id" = ${fileId}::uuid FOR UPDATE`
}
