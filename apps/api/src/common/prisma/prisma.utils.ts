import { Prisma } from './generated/client'
import {
  FOREIGN_KEY_ERROR_CODE,
  NOT_FOUND_ERROR_CODE,
  UNIQUE_CONSTRAINT_ERROR_CODE,
} from './prisma.constants'

export function isUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false

  return error.code === UNIQUE_CONSTRAINT_ERROR_CODE
}

export function isNotFoundError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false

  return error.code === NOT_FOUND_ERROR_CODE
}

export function isForeignKeyError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false

  return error.code === FOREIGN_KEY_ERROR_CODE
}
