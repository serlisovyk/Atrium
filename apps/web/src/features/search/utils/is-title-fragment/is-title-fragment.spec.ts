import { describe, expect, test } from 'vitest'
import { SEARCH_DESCRIPTION_TASK, SEARCH_TITLE_TASK } from '../../testing'
import { isTitleFragment } from './is-title-fragment'

describe('isTitleFragment', () => {
  test('is true when the pieces join into the title', () => {
    expect(isTitleFragment(SEARCH_TITLE_TASK)).toBe(true)
  })

  test('is false when the pieces are a part of the description', () => {
    expect(isTitleFragment(SEARCH_DESCRIPTION_TASK)).toBe(false)
  })
})
