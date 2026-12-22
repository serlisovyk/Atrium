import { describe, expect, test } from 'vitest'
import { FILE_RULES } from '@atrium/shared'
import { toMegabytes } from './to-megabytes'

describe('toMegabytes', () => {
  test('counts a megabyte as 1024 × 1024 bytes', () => {
    expect(toMegabytes(FILE_RULES.avatar.sizeMax)).toBe(5)
  })
})
