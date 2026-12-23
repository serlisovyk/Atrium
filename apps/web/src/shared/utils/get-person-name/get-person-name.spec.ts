import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { getPersonName } from './get-person-name'

describe('getPersonName', () => {
  test('keeps the name of a person', () => {
    expect(getPersonName('Ada', i18n.t)).toBe('Ada')
  })

  test.each([null, undefined])('names a person who is gone for %s', (name) => {
    expect(getPersonName(name, i18n.t)).toBe('Видалений користувач')
  })

  test('speaks the current language', async () => {
    await i18n.changeLanguage('en')

    expect(getPersonName(null, i18n.getFixedT('en'))).toBe('Deleted user')
  })
})
