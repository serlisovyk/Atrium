import { afterEach, describe, expect, test } from 'vitest'
import { MAIN_CONTENT_ID } from '../../constants'
import { focusPage } from './focus-page'

afterEach(() => {
  document.body.replaceChildren()
})

function mount(html: string) {
  document.body.innerHTML = `<main id="${MAIN_CONTENT_ID}" tabindex="-1">${html}</main>`
}

describe('focusPage', () => {
  test('focuses the first h1 of the main area and makes it focusable', () => {
    mount('<h2>Other</h2><h1>First</h1><h1>Second</h1>')

    focusPage()

    expect(document.querySelector('h1')).toHaveFocus()
    expect(document.querySelector('h1')).toHaveAttribute('tabindex', '-1')
  })

  test('focuses <main> when there is no h1', () => {
    mount('<h2>Section</h2>')

    focusPage()

    expect(document.querySelector('main')).toHaveFocus()
  })

  test('does nothing when there is no main area', () => {
    document.body.innerHTML = '<h1>Heading</h1>'

    focusPage()

    expect(document.body).toHaveFocus()
  })
})
