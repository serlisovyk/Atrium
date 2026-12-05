import { Prisma } from './generated/client'
import { UNIQUE_CONSTRAINT_ERROR_CODE } from './prisma.constants'

export function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false

  return error.code === UNIQUE_CONSTRAINT_ERROR_CODE
}
