import { describe, expect, test } from 'vitest'
import { hasAuditFilters } from './has-audit-filters'

describe('hasAuditFilters', () => {
  test('is false for a page alone', () => {
    expect(hasAuditFilters({ page: 3 })).toBe(false)
    expect(hasAuditFilters({ page: 1, pageSize: 5, searchTerm: undefined })).toBe(
      false,
    )
  })

  test.each([
    { page: 1, searchTerm: 'Марта' },
    { page: 1, type: 'project_created' },
    { page: 1, actorId: 'a-user' },
    { page: 1, from: '2026-12-01' },
    { page: 1, to: '2026-12-13' },
  ])('is true for %j', (request) => {
    expect(hasAuditFilters(request)).toBe(true)
  })
})
