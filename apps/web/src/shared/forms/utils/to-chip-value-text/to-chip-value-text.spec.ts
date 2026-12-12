import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import type { FormFieldBaseConfig } from '../../types'
import { toChipValueText } from './to-chip-value-text'

const LOCALE = 'uk'

function field(
  overrides: Partial<FormFieldBaseConfig<{ value: string }>>,
): FormFieldBaseConfig<{ value: string }> {
  return { name: 'value', type: 'text', label: 'tasks.fields.title', ...overrides }
}

function textOf(config: FormFieldBaseConfig<{ value: string }>, value: unknown) {
  return toChipValueText(config, value, i18n.t, LOCALE)
}

describe('toChipValueText', () => {
  test('is the translated or literal text of the chosen option of a select', () => {
    const config = field({
      type: 'select',
      options: [
        { value: 'none', label: 'tasks.options.priority.none' },
        { value: 'ada', text: 'Ada' },
      ],
    })

    expect(textOf(config, 'none')).toBe('Без пріоритету')
    expect(textOf(config, 'ada')).toBe('Ada')
  })

  test('is nothing for an empty value of any type', () => {
    const select = field({
      type: 'select',
      options: [{ value: '', label: 'tasks.options.unassigned' }],
    })

    expect(textOf(select, '')).toBeUndefined()
    expect(textOf(field({ type: 'date' }), '')).toBeUndefined()
    expect(textOf(field({ type: 'combobox' }), '')).toBeUndefined()
    expect(textOf(field({ type: 'multiselect' }), [])).toBeUndefined()
  })

  test('is nothing for a select value that is not an option', () => {
    expect(textOf(field({ type: 'select', options: [] }), 'gone')).toBeUndefined()
  })

  test('writes a date in the language with its year', () => {
    expect(textOf(field({ type: 'date' }), '2026-12-31')).toBe('31 груд. 2026 р.')
  })

  test('joins the options chosen in a multiselect, in the order of the value', () => {
    const config = field({
      type: 'multiselect',
      options: [
        { value: 'bug', text: 'bug' },
        { value: 'docs', text: 'docs' },
      ],
    })

    expect(textOf(config, ['docs', 'bug', 'gone'])).toBe('docs, bug')
  })

  test('keeps the text of a combobox or a text field', () => {
    expect(textOf(field({ type: 'combobox' }), '1г 30хв')).toBe('1г 30хв')
    expect(textOf(field({ type: 'text' }), 'Plan')).toBe('Plan')
  })
})
