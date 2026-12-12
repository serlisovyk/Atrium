import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { toComboboxOptions } from './to-combobox-options'

describe('toComboboxOptions', () => {
  test('keeps the text of a text option and translates a keyed one', () => {
    expect(
      toComboboxOptions(
        [
          { value: '120', text: '2г' },
          { value: 'none', label: 'tasks.options.unassigned' },
        ],
        i18n.t,
      ),
    ).toEqual([
      { value: '120', label: '2г' },
      { value: 'none', label: 'Не призначено' },
    ])
  })

  test('is an empty list for no options', () => {
    expect(toComboboxOptions([], i18n.t)).toEqual([])
  })
})
