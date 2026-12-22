import { describe, expect, test } from 'vitest'
import {
  toContentDisposition,
  toLinkSignedAt,
} from '@modules/platform/files/files.utils'

describe('toLinkSignedAt', () => {
  test.each([
    ['2026-12-22T10:00:00.000Z', '2026-12-22T10:00:00.000Z'],
    ['2026-12-22T10:59:59.999Z', '2026-12-22T10:00:00.000Z'],
    ['2026-12-22T11:00:00.000Z', '2026-12-22T11:00:00.000Z'],
  ])('rounds %s down to the hour', (now, signedAt) => {
    expect(toLinkSignedAt(new Date(now)).toISOString()).toBe(signedAt)
  })
})

describe('toContentDisposition', () => {
  test('shows an attached picture inline and keeps its name', () => {
    expect(toContentDisposition('план.png', 'image/webp', 'attachment')).toBe(
      'inline; filename="____.png"; filename*=UTF-8\'\'%D0%BF%D0%BB%D0%B0%D0%BD.png',
    )
  })

  test.each(['image/png', 'image/jpeg', 'image/webp'])('shows %s inline', (mime) => {
    expect(toContentDisposition('a.png', mime, 'avatar')).toBe('inline')
  })

  test.each([
    ['report.pdf', 'report.pdf', 'report.pdf'],
    ['a "b" \\ c.txt', 'a _b_ _ c.txt', 'a%20%22b%22%20%5C%20c.txt'],
    ["it's (1)*.txt", "it's (1)*.txt", 'it%27s%20%281%29%2A.txt'],
    ['план.txt', '____.txt', '%D0%BF%D0%BB%D0%B0%D0%BD.txt'],
    ['a;b=%.txt', 'a;b=_.txt', 'a%3Bb%3D%25.txt'],
    ['😀.txt', '_.txt', '%F0%9F%98%80.txt'],
  ])('downloads %s under its name', (name, fallback, encoded) => {
    expect(toContentDisposition(name, 'text/plain', 'attachment')).toBe(
      `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`,
    )
  })
})
