import { Prisma } from '@common/prisma'

export const UNIQUE_VIOLATION = 'P2002'

export const NOT_FOUND = 'P2025'

const FOREIGN_KEY_VIOLATION = 'P2003'

export function createError(code: string, message: string) {
  return new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: 'test',
  })
}

export function createForeignKeyError(child: string, foreignKey: string) {
  return createError(
    FOREIGN_KEY_VIOLATION,
    `Foreign key constraint violated on the constraint: ${child}_${foreignKey}_fkey`,
  )
}
