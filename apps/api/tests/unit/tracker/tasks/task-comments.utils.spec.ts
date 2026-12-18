import { describe, expect, test } from 'vitest'
import { findNewMentionIds } from '@modules/tracker/tasks/comments/task-comments.utils'

const AUTHOR = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2a'

const BOB = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const CAROL = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'

function mention(userId: string) {
  return `@[Name](user:${userId})`
}

describe('findNewMentionIds', () => {
  test('a new comment names everyone it mentions', () => {
    const body = `${mention(BOB)} ${mention(CAROL)}`

    expect(findNewMentionIds(body, '', AUTHOR)).toEqual([BOB, CAROL])
  })

  test('the author is never named', () => {
    expect(findNewMentionIds(mention(AUTHOR), '', AUTHOR)).toEqual([])
  })

  test('an edit names only those the previous text did not mention', () => {
    const previous = mention(BOB)

    const body = `${mention(BOB)} ${mention(CAROL)}`

    expect(findNewMentionIds(body, previous, AUTHOR)).toEqual([CAROL])
  })

  test('a person removed and written again is not new when the text kept them', () => {
    expect(findNewMentionIds(`hi ${mention(BOB)}`, mention(BOB), AUTHOR)).toEqual([])
  })

  test('a person who was only in code before is new once written outside it', () => {
    const previous = `\`${mention(BOB)}\``

    expect(findNewMentionIds(mention(BOB), previous, AUTHOR)).toEqual([BOB])
  })

  test('a text without mentions names nobody', () => {
    expect(findNewMentionIds('Looks good', '', AUTHOR)).toEqual([])
  })
})
