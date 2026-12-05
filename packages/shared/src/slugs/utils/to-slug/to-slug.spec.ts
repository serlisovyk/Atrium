import { describe, expect, test } from 'vitest'
import { toSlug } from './to-slug'

describe('toSlug', () => {
  test('transliterates a Ukrainian name', () => {
    expect(toSlug('Мій простір')).toBe('mii-prostir')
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
  ])('transliterates the word %s as %s', (text, slug) => {
    expect(toSlug(text)).toBe(slug)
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
    ['Згадка Їжака', 'zghadka-yizhaka'],
  ])(
    'uses the initial form of a letter at the start of a word: %s as %s',
    (text, slug) => {
      expect(toSlug(text)).toBe(slug)
    },
  )

  test.each([
    ['Мыши', 'myshy'],
    ['Эхо', 'ekho'],
    ['Объект', 'obekt'],
    ['Ёлка', 'yolka'],
    ['Моё', 'moio'],
  ])('transliterates the Russian word %s as %s', (text, slug) => {
    expect(toSlug(text)).toBe(slug)
  })

  test('lowercases latin letters and keeps digits', () => {
    expect(toSlug('Team ALPHA 7')).toBe('team-alpha-7')
  })

  test('turns spaces and punctuation into single hyphens', () => {
    expect(toSlug('  Hello,   World! / Q3_2026  ')).toBe('hello-world-q3-2026')
  })

  test('mixes the scripts of one text', () => {
    expect(toSlug('Проєкт Atrium 2026')).toBe('proiekt-atrium-2026')
  })

  test.each([
    ['only punctuation', '!!!'],
    ['an emoji', '😀'],
    ['only spaces', '   '],
    ['an empty text', ''],
    ['two characters', 'Я'],
    ['a latin pair', 'ab'],
  ])('is an empty string for %s', (_label, text) => {
    expect(toSlug(text)).toBe('')
  })

  test('cuts a long text to 48 characters', () => {
    expect(toSlug('a'.repeat(60))).toBe('a'.repeat(48))
  })

  test('drops the hyphen a cut leaves at the end', () => {
    const text = `${'a'.repeat(47)} bbb`

    expect(toSlug(text)).toBe('a'.repeat(47))
  })
})
