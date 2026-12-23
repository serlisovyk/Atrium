import { describe, expect, test } from 'vitest'
import { FILE_REFERENCE_PATTERN } from '@/files/constants'
import { toFileReference } from './to-file-reference'

const ID = '0195d6c0-0000-7000-8000-000000000001'

describe('toFileReference', () => {
  test('writes the address a text keeps for a file', () => {
    expect(toFileReference(ID)).toBe(`atrium-file:${ID}`)
  })

  test('is read back by the pattern, every one of a text', () => {
    const other = '0195D6C0-0000-7000-8000-00000000000A'
    const text = `![a](${toFileReference(ID)}) ![b](${toFileReference(other)})`

    const ids = [...text.matchAll(FILE_REFERENCE_PATTERN)].map((match) => match[1])

    expect(ids).toEqual([ID, other])
  })

  test.each(['atrium-file:tmp', `file:${ID}`, ID])('reads nothing in %s', (text) => {
    expect(text.matchAll(FILE_REFERENCE_PATTERN).toArray()).toEqual([])
  })
})
