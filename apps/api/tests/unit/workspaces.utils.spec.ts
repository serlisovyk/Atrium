import { describe, expect, test } from 'vitest'
import { toSlugBase, toSlugCandidate } from '@modules/workspaces/workspaces.utils'

describe('toSlugBase', () => {
  test('transliterates a Ukrainian name', () => {
    expect(toSlugBase('Мій простір')).toBe('mii-prostir')
  })

  test.each([
    ['Київ', 'kyiv'],
    ['Львів', 'lviv'],
    ['Чернівці', 'chernivtsi'],
    ['Щука', 'shchuka'],
    ['Хліб', 'khlib'],
    ['Ґанок', 'ganok'],
    ['Житомир', 'zhytomyr'],
    ['Згорани', 'zghorany'],
    ['Розгон', 'rozghon'],
    ['Мар’яна', 'mariana'],
    ["Мар'яна", 'mariana'],
    ['Сонь', 'son'],
  ])('transliterates the word %s as %s', (name, slug) => {
    expect(toSlugBase(name)).toBe(slug)
  })

  test.each([
    ['Єнот', 'yenot'],
    ['Україна', 'ukraina'],
    ['Їжак', 'yizhak'],
    ['Йод', 'yod'],
    ['Юрій', 'yurii'],
    ['Яблуко', 'yabluko'],
    ['Мая', 'maia'],
    ['Мою', 'moiu'],
    ['Моє', 'moie'],
    ['Мій Їжак', 'mii-yizhak'],
  ])(
    'uses the initial form of a letter at the start of a word: %s as %s',
    (name, slug) => {
      expect(toSlugBase(name)).toBe(slug)
    },
  )

  test.each([
    ['Мыши', 'myshy'],
    ['Эхо', 'ekho'],
    ['Объект', 'obekt'],
    ['Ёлка', 'yolka'],
    ['Моё', 'moio'],
  ])('transliterates the Russian word %s as %s', (name, slug) => {
    expect(toSlugBase(name)).toBe(slug)
  })

  test('lowercases latin letters and keeps digits', () => {
    expect(toSlugBase('Team ALPHA 7')).toBe('team-alpha-7')
  })

  test('turns spaces and punctuation into single hyphens', () => {
    expect(toSlugBase('  Hello,   World! / Q3_2026  ')).toBe('hello-world-q3-2026')
  })

  test('mixes the scripts of one name', () => {
    expect(toSlugBase('Проєкт Atrium 2026')).toBe('proiekt-atrium-2026')
  })

  test.each([
    ['only punctuation', '!!!'],
    ['an emoji', '😀'],
    ['only spaces', '   '],
    ['an empty name', ''],
    ['two characters', 'Я'],
    ['a latin pair', 'ab'],
  ])('falls back to the default slug for %s', (_label, name) => {
    expect(toSlugBase(name)).toBe('workspace')
  })

  test('cuts a long name to 48 characters', () => {
    expect(toSlugBase('a'.repeat(60))).toBe('a'.repeat(48))
  })

  test('drops the hyphen a cut leaves at the end', () => {
    const name = `${'a'.repeat(47)} bbb`

    expect(toSlugBase(name)).toBe('a'.repeat(47))
  })
})

describe('toSlugCandidate', () => {
  test('is the base itself on the first attempt', () => {
    expect(toSlugCandidate('team', 1)).toBe('team')
  })

  test.each([
    [2, 'team-2'],
    [3, 'team-3'],
    [10, 'team-10'],
  ])('appends the attempt number: attempt %i is %s', (attempt, slug) => {
    expect(toSlugCandidate('team', attempt)).toBe(slug)
  })

  test('cuts the base so that the suffix fits in 48 characters', () => {
    const candidate = toSlugCandidate('a'.repeat(48), 12)

    expect(candidate).toBe(`${'a'.repeat(45)}-12`)
    expect(candidate).toHaveLength(48)
  })

  test('drops the hyphen of the base that the cut leaves at the end', () => {
    const base = `${'a'.repeat(45)}-bc`

    expect(toSlugCandidate(base, 2)).toBe(`${'a'.repeat(45)}-2`)
  })
})
