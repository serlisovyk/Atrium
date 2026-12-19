import { describe, expect, test } from 'vitest'
import { auditSearchSchema, workspaceAuditSearchSchema } from './audit.schemas'

const ACTOR_ID = '2a1d0c47-6b0e-4a1f-9d0b-0c8f6a1e0b02'

describe('auditSearchSchema', () => {
  test('keeps the page', () => {
    expect(auditSearchSchema.parse({ page: 3 })).toEqual({ page: 3 })
  })

  test('accepts an empty address', () => {
    expect(auditSearchSchema.parse({})).toEqual({})
  })

  test('reads a page given as text', () => {
    expect(auditSearchSchema.parse({ page: '2' })).toEqual({ page: 2 })
  })

  test.each([0, -1, 1.5, 'second', 10_001])('drops the page %s', (page) => {
    expect(auditSearchSchema.parse({ page })).toEqual({})
  })

  test('keeps the text, the groups and the days', () => {
    const search = {
      searchTerm: 'Марта',
      group: 'projects,members',
      from: '2026-12-01',
      to: '2026-12-13',
    }

    expect(auditSearchSchema.parse(search)).toEqual(search)
  })

  test('reads a text the router parsed into a number or a boolean', () => {
    expect(auditSearchSchema.parse({ searchTerm: 2026 })).toEqual({
      searchTerm: '2026',
    })
    expect(auditSearchSchema.parse({ searchTerm: true })).toEqual({
      searchTerm: 'true',
    })
  })

  test('trims the text and drops an empty or too long one', () => {
    expect(auditSearchSchema.parse({ searchTerm: ' Марта ' })).toEqual({
      searchTerm: 'Марта',
    })
    expect(auditSearchSchema.parse({ searchTerm: '   ' })).toEqual({})
    expect(auditSearchSchema.parse({ searchTerm: 'a'.repeat(101) })).toEqual({})
  })

  test.each(['', 'projects,unknown', 'unknown', ',', 5])(
    'drops the groups %j',
    (group) => {
      expect(auditSearchSchema.parse({ group })).toEqual({})
    },
  )

  test.each(['2026-13-01', 'yesterday', '2026-12-1', 20_261_201])(
    'drops the day %j',
    (day) => {
      expect(auditSearchSchema.parse({ from: day, to: day })).toEqual({})
    },
  )

  test('drops the end that is before the start', () => {
    expect(
      auditSearchSchema.parse({ from: '2026-12-13', to: '2026-12-01' }),
    ).toEqual({ from: '2026-12-13' })
  })

  test('keeps one day as both ends', () => {
    const search = { from: '2026-12-13', to: '2026-12-13' }

    expect(auditSearchSchema.parse(search)).toEqual(search)
  })

  test('has no author', () => {
    expect(auditSearchSchema.parse({ actorId: ACTOR_ID })).toEqual({})
  })
})

describe('workspaceAuditSearchSchema', () => {
  test('keeps the author', () => {
    expect(workspaceAuditSearchSchema.parse({ actorId: ACTOR_ID, page: 2 })).toEqual(
      {
        actorId: ACTOR_ID,
        page: 2,
      },
    )
  })

  test('drops an author that is not an id', () => {
    expect(workspaceAuditSearchSchema.parse({ actorId: 'Марта' })).toEqual({})
  })

  test('drops the end that is before the start', () => {
    expect(
      workspaceAuditSearchSchema.parse({ from: '2026-12-13', to: '2026-12-01' }),
    ).toEqual({ from: '2026-12-13' })
  })
})
