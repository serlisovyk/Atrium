import { describe, expect, test } from 'vitest'
import { LANGUAGES } from '@shared/i18n'
import { PRIVACY_TEXTS } from './privacy-texts.constants'

const CONSTANTS = import.meta.glob<string>('/src/**/*.constants.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const STORAGE_KEY_PATTERN = /'(atrium\.[A-Za-z.]+?)\.?'/g

function readStorageKeys() {
  return Object.values(CONSTANTS).flatMap((source) =>
    Array.from(source.matchAll(STORAGE_KEY_PATTERN), (match) => match[1]),
  )
}

function readParts(text: string) {
  return text.match(/^## .+$/gm) ?? []
}

describe('PRIVACY_TEXTS', () => {
  test.each(LANGUAGES)('has a text in %s', (language) => {
    expect(PRIVACY_TEXTS[`../content/${language}/privacy.md`]).toContain('## ')
  })

  test('has the same number of parts in every language', () => {
    const [first, ...others] = LANGUAGES.map((language) =>
      readParts(PRIVACY_TEXTS[`../content/${language}/privacy.md`] ?? ''),
    )

    for (const parts of others) expect(parts).toHaveLength(first?.length ?? 0)
  })

  test('has no heading of the first level', () => {
    for (const text of Object.values(PRIVACY_TEXTS)) {
      expect(text).not.toMatch(/^# /m)
    }
  })

  test('finds the storage keys the code writes', () => {
    expect(readStorageKeys()).toEqual(
      expect.arrayContaining(['atrium.theme', 'atrium.draft', 'atrium.reloadedAt']),
    )
  })

  test.each(LANGUAGES)('names every storage key of the code in %s', (language) => {
    const text = PRIVACY_TEXTS[`../content/${language}/privacy.md`] ?? ''

    for (const key of readStorageKeys()) expect(text).toContain(key)
  })

  test('names the refresh cookie in every language', () => {
    for (const text of Object.values(PRIVACY_TEXTS)) {
      expect(text).toContain('atrium_refresh')
    }
  })
})
