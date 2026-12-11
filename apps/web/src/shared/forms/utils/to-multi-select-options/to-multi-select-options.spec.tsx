import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { toMultiSelectOptions } from './to-multi-select-options'

describe('toMultiSelectOptions', () => {
  test('translates the label of a keyed option and gives it no content', () => {
    const [option] = toMultiSelectOptions(
      [{ value: 'none', label: 'tasks.options.unassigned' }],
      i18n.t,
    )

    expect(option).toEqual({ value: 'none', text: 'Не призначено' })
  })

  test('keeps the text of a text option and has no content for it without a colour', () => {
    const [option] = toMultiSelectOptions([{ value: 'docs', text: 'docs' }], i18n.t)

    expect(option).toEqual({ value: 'docs', text: 'docs', content: undefined })
  })

  test('draws a text option with a colour as a chip of that name', () => {
    const [option] = toMultiSelectOptions(
      [{ value: 'bug', text: 'bug', color: 'red' }],
      i18n.t,
    )

    render(<>{option?.content}</>)

    expect(screen.getByText('bug')).toBeVisible()
  })

  test('is an empty list for no options', () => {
    expect(toMultiSelectOptions([], i18n.t)).toEqual([])
  })
})
