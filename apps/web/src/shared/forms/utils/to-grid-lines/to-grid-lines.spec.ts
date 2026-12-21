import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { toGridLines } from './to-grid-lines'

describe('toGridLines', () => {
  test('translates the label of a key option and keeps a ready text', () => {
    const lines = toGridLines(
      [
        { value: 'owner', label: 'roles.owner' },
        { value: 'custom', text: 'Own text' },
      ],
      i18n.t,
    )

    expect(lines).toEqual([
      { value: 'owner', label: 'Власник' },
      { value: 'custom', label: 'Own text' },
    ])
  })
})
