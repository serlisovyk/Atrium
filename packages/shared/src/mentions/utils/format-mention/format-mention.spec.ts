import { describe, expect, test } from 'vitest'
import { findMentions } from '../find-mentions'
import { formatMention } from './format-mention'

const OLENA = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

describe('formatMention', () => {
  test('writes a mention by the id with the name as the label', () => {
    expect(formatMention(OLENA, 'Олена')).toBe(`@[Олена](user:${OLENA})`)
  })

  test.each([
    ['brackets', 'Ol[en]a', 'Ol en a'],
    ['backticks', 'Ol`ena', 'Ol ena'],
    ['a backslash', 'Olena\\', 'Olena'],
    ['a line break', 'Olena\nK', 'Olena K'],
  ])('drops %s from the label', (_name, name, label) => {
    expect(formatMention(OLENA, name)).toBe(`@[${label}](user:${OLENA})`)
  })

  test.each([[''], ['  '], ['[]']])('gives %j a label that still parses', (name) => {
    expect(findMentions(formatMention(OLENA, name))).toHaveLength(1)
  })
})
