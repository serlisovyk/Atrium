import { describe, expect, test } from 'vitest'
import { parseCommentAnchor, toCommentAnchor } from './comment-anchor'

const ID = 'd0000000-0000-4000-8000-000000000003'

describe('toCommentAnchor', () => {
  test('prefixes the id of the comment', () => {
    expect(toCommentAnchor(ID)).toBe(`comment-${ID}`)
  })
})

describe('parseCommentAnchor', () => {
  test('gives the id of the comment back', () => {
    expect(parseCommentAnchor(toCommentAnchor(ID))).toBe(ID)
  })

  test('gives nothing for another hash or an empty one', () => {
    expect(parseCommentAnchor('')).toBeNull()
    expect(parseCommentAnchor('description')).toBeNull()
    expect(parseCommentAnchor('comment-')).toBeNull()
  })
})
