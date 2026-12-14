import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'

const GUEST = { isSignedIn: false }

function sidebar() {
  return within(screen.getByRole('navigation', { hidden: true }))
}

describe('HelpLayout', () => {
  test('opens a section for a guest in the current language, under one heading', async () => {
    await renderRoute('/help/start', GUEST)

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Початок роботи' }),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Створіть проєкт' }),
    ).toBeVisible()
    expect(
      sidebar().getByRole('link', { name: 'Початок роботи', hidden: true }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('changes the text with the language', async () => {
    await renderRoute('/help/start', GUEST)

    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'English', hidden: true }),
    )

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Getting started' }),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Create a project' }),
    ).toBeVisible()
  })

  test('offers a guest to sign in and a signed in user to go back to the app', async () => {
    await renderRoute('/help', GUEST)

    expect(await screen.findByRole('link', { name: 'Увійти' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(screen.queryByRole('link', { name: 'До застосунку' })).toBeNull()
  })

  test('shows the way back to the app with a session', async () => {
    await renderRoute('/help')

    expect(
      await screen.findByRole('link', { name: 'До застосунку' }),
    ).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: 'Увійти' })).toBeNull()
  })

  test('shows the start cards and a card of every section on the home', async () => {
    await renderRoute('/help', GUEST)

    expect(screen.getByRole('heading', { level: 1, name: 'Довідка' })).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Як створити проєкт?' }),
    ).toHaveAttribute('href', '/help/start')
    expect(
      screen.getByRole('link', { name: /Початок роботи/, description: undefined }),
    ).toBeVisible()
  })

  describe('the search', () => {
    test('keeps the section whose subheading matches and highlights the match', async () => {
      await renderRoute('/help/start', GUEST)

      fillField('Пошук у довідці', 'запросі')

      await waitFor(() => {
        expect(
          sidebar().getByText('Запросі', { selector: 'mark' }),
        ).toBeInTheDocument()
      })
      expect(
        sidebar().getByRole('link', { name: /Початок роботи/, hidden: true }),
      ).toBeInTheDocument()
    })

    test('says nothing was found for a word that is nowhere', async () => {
      await renderRoute('/help/start', GUEST)

      fillField('Пошук у довідці', 'календар')

      expect(await sidebar().findByText('Нічого не знайдено')).toBeInTheDocument()
      expect(
        sidebar().queryByRole('link', { name: /Початок роботи/, hidden: true }),
      ).toBeNull()
    })

    test('reads the text from the address', async () => {
      await renderRoute('/help/start?q=клавіатур', GUEST)

      expect(screen.getByLabelText('Пошук у довідці')).toHaveValue('клавіатур')
      expect(
        sidebar().getByText('клавіатур', { selector: 'mark' }),
      ).toBeInTheDocument()
    })
  })

  test('shows the not-found page for an unknown section, inside the layout', async () => {
    await renderRoute('/help/nope', GUEST)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
  })

  test('titles the tab of an unknown section as not found', async () => {
    await renderRoute('/help/nope', GUEST)

    await waitFor(() => expect(document.title).toBe('Сторінку не знайдено · Atrium'))
  })

  test('opens the shortcuts dialog with the question mark for a guest too', async () => {
    stubMatchMedia(true)

    await renderRoute('/help', GUEST)

    fireEvent.keyDown(document.body, { key: '?', code: 'Slash', shiftKey: true })

    expect(
      await screen.findByRole('dialog', { name: 'Гарячі клавіші' }),
    ).toBeVisible()
  })

  test('sets the tab title', async () => {
    await renderRoute('/help/start', GUEST)

    await waitFor(() =>
      expect(document.title).toBe('Початок роботи · Довідка · Atrium'),
    )
  })
})
