import { Prisma } from '@common/prisma'
import type { RankedId } from './rank.types'

export function toRankValues(renumbered: readonly RankedId[]): Prisma.Sql {
  const rows = renumbered.map(
    ({ id, rank }) => Prisma.sql`(${id}::uuid, ${rank}::text)`,
  )

  return Prisma.sql`(VALUES ${Prisma.join(rows)}) AS renumbered(id, rank)`
}
