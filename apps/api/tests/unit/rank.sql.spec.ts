import { describe, expect, test } from 'vitest'
import { Prisma } from '@common/prisma'
import { toRankValues } from '@shared/sql'

describe('toRankValues', () => {
  test('lists every id and rank as a parameter pair of one VALUES list', () => {
    const { text, values } = Prisma.sql`SELECT * FROM ${toRankValues([
      { id: 'first', rank: 'a' },
      { id: 'second', rank: 'b' },
    ])}`

    expect(text).toContain('VALUES ($1::uuid, $2::text),($3::uuid, $4::text)')
    expect(text).toContain('AS renumbered(id, rank)')
    expect(values).toEqual(['first', 'a', 'second', 'b'])
  })
})
