import { describe, expect, test } from 'vitest'
import { HELP_SECTION_ID } from '@shared/constants'
import { LANGUAGES } from '@shared/i18n'
import { HELP_SECTIONS } from './help-sections.constants'
import { HELP_TEXTS } from './help-texts.constants'

const SECTION_IDS = HELP_SECTIONS.map(({ id }) => id)

describe('HELP_SECTIONS', () => {
  test('lists every section id of the app, in order', () => {
    expect(SECTION_IDS).toEqual(Object.values(HELP_SECTION_ID))
  })

  test.each(SECTION_IDS)('%s has a text in every language', (id) => {
    for (const language of LANGUAGES) {
      expect(HELP_TEXTS[`../content/${language}/${id}.md`]).toBeTruthy()
    }
  })

  test('has no text without a section', () => {
    const expected = SECTION_IDS.flatMap((id) =>
      LANGUAGES.map((language) => `../content/${language}/${id}.md`),
    )

    expect(Object.keys(HELP_TEXTS).toSorted()).toEqual(expected.toSorted())
  })

  test.each(SECTION_IDS)('%s has a title key and a card line key', (id) => {
    const section = HELP_SECTIONS.find((entry) => entry.id === id)

    expect(section?.titleKey).toBe(`help.sections.${id}`)
    expect(section?.descriptionKey).toBe(`help.cards.${id}`)
  })
})
