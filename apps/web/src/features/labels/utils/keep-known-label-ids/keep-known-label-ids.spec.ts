import { describe, expect, test } from 'vitest'
import { BUG_LABEL, DESIGN_LABEL, LABELS } from '../../testing'
import { keepKnownLabelIds } from './keep-known-label-ids'

const GONE_ID = 'c0000000-0000-4000-8000-0000000000ff'

describe('keepKnownLabelIds', () => {
  test('keeps the ids of the labels the project has, in their order', () => {
    expect(keepKnownLabelIds([DESIGN_LABEL.id, BUG_LABEL.id], LABELS)).toEqual([
      DESIGN_LABEL.id,
      BUG_LABEL.id,
    ])
  })

  test('drops the id of a label the project no longer has', () => {
    expect(keepKnownLabelIds([BUG_LABEL.id, GONE_ID], LABELS)).toEqual([
      BUG_LABEL.id,
    ])
  })

  test('drops everything when the project has no labels', () => {
    expect(keepKnownLabelIds([BUG_LABEL.id], [])).toEqual([])
  })

  test('is an empty list for no ids', () => {
    expect(keepKnownLabelIds([], LABELS)).toEqual([])
  })
})
