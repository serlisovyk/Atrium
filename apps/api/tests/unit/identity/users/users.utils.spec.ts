import { describe, expect, test } from 'vitest'
import { toSearchFilter } from '@modules/identity/users/users.utils'

function searchedText(searchTerm: string) {
  const filter = toSearchFilter(searchTerm)

  return filter?.OR?.map((condition) => {
    const field = condition.email ?? condition.name

    return typeof field === 'object' ? field.contains : undefined
  })
}

describe('toSearchFilter', () => {
  test.each([undefined, ''])('has no filter for %j', (searchTerm) => {
    expect(toSearchFilter(searchTerm)).toBeUndefined()
  })

  test('matches the email or the name, in any letter case', () => {
    expect(toSearchFilter('ada')).toEqual({
      OR: [
        { email: { contains: 'ada', mode: 'insensitive' } },
        { name: { contains: 'ada', mode: 'insensitive' } },
      ],
    })
  })

  test.each([
    ['100%', '100\\%'],
    ['a_b', 'a\\_b'],
    ['a\\b', 'a\\\\b'],
  ])('escapes the LIKE wildcards of "%s"', (searchTerm, escaped) => {
    expect(searchedText(searchTerm)).toEqual([escaped, escaped])
  })
})
