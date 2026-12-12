import { describe, expect, test } from 'vitest'
import { BUG_LABEL, DOCS_LABEL } from '../../testing'
import { toLabelOptions } from './to-label-options'

describe('toLabelOptions', () => {
  test('makes an option of the id, the name and the colour of each label', () => {
    expect(toLabelOptions([BUG_LABEL, DOCS_LABEL])).toEqual([
      { value: BUG_LABEL.id, text: 'bug', color: 'red' },
      { value: DOCS_LABEL.id, text: 'docs', color: 'blue' },
    ])
  })

  test('is an empty list for no labels', () => {
    expect(toLabelOptions([])).toEqual([])
  })
})
