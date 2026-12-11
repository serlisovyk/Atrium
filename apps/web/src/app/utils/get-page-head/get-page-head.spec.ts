import { describe, expect, test } from 'vitest'
import { getPageHead } from './get-page-head'

describe('getPageHead', () => {
  test('joins the parts and ends with the app name', () => {
    expect(getPageHead([], 'Дошка', 'WEB')).toEqual({
      meta: [{ title: 'Дошка · WEB · Atrium' }],
    })
  })

  test('is the app name alone without parts', () => {
    expect(getPageHead([])).toEqual({ meta: [{ title: 'Atrium' }] })
  })

  test('drops a part that is missing', () => {
    expect(getPageHead([], 'Учасники', undefined)).toEqual({
      meta: [{ title: 'Учасники · Atrium' }],
    })
  })

  test('shows the page-not-found title when a match is not found', () => {
    const matches = [{ status: 'success' }, { status: 'notFound' }]

    expect(getPageHead(matches, 'Дошка')).toEqual({
      meta: [{ title: 'Сторінку не знайдено · Atrium' }],
    })
  })

  test('shows the error title when a match failed', () => {
    expect(getPageHead([{ status: 'error' }], 'Дошка')).toEqual({
      meta: [{ title: 'Щось пішло не так · Atrium' }],
    })
  })
})
