import { expect, test } from 'vitest'
import { toKeyedFragment } from './to-keyed-fragment'

test('toKeyedFragment gives each piece the offset of its start in the line', () => {
  expect(
    toKeyedFragment([
      { text: 'Draw the ', isMatch: false },
      { text: 'footer', isMatch: true },
    ]),
  ).toEqual([
    { text: 'Draw the ', isMatch: false, offset: 0 },
    { text: 'footer', isMatch: true, offset: 9 },
  ])
})
