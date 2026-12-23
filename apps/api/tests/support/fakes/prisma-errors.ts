import { Prisma } from '@common/prisma/generated/client'

export function toForeignKeyError() {
  return new Prisma.PrismaClientKnownRequestError('Foreign key violated', {
    code: 'P2003',
    clientVersion: Prisma.prismaVersion.client,
  })
}
