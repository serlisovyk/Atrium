import { describe, expect, test } from 'vitest'
import { findMentionedUserIds } from './find-mentioned-user-ids'

const OLENA = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const OKSANA = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'

describe('findMentionedUserIds', () => {
  test('lists each mentioned person once, in the order of the first mention', () => {
    const text = `@[a](user:${OKSANA}) @[b](user:${OLENA}) @[c](user:${OKSANA})`

    expect(findMentionedUserIds(text)).toEqual([OKSANA, OLENA])
  })

  test('is empty for a text without mentions', () => {
    expect(findMentionedUserIds('Looks good')).toEqual([])
  })
})
