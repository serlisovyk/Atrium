import { describe, expect, test } from 'vitest'
import { parsePaletteText } from './parse-palette-text'

describe('parsePaletteText', () => {
  test('trims the text', () => {
    expect(parsePaletteText('  footer ')).toEqual({
      isCommandsOnly: false,
      term: 'footer',
    })
  })

  test('takes the text after > as the term of the commands', () => {
    expect(parsePaletteText('> тема ')).toEqual({
      isCommandsOnly: true,
      term: 'тема',
    })
    expect(parsePaletteText(' >тема')).toEqual({
      isCommandsOnly: true,
      term: 'тема',
    })
  })

  test('takes a lone > as a request for every command', () => {
    expect(parsePaletteText('>')).toEqual({ isCommandsOnly: true, term: '' })
  })

  test('leaves a > inside the text alone', () => {
    expect(parsePaletteText('a > b')).toEqual({
      isCommandsOnly: false,
      term: 'a > b',
    })
  })

  test('takes an empty text as no term', () => {
    expect(parsePaletteText('')).toEqual({ isCommandsOnly: false, term: '' })
  })
})
