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

  test('links to the privacy page from the home', async () => {
    await renderRoute('/help', GUEST)

    expect(screen.getByRole('link', { name: 'Конфіденційність' })).toHaveAttribute(
      'href',
      '/privacy',
    )
  })

  test('shows the start cards and a card of every section on the home', async () => {
    await renderRoute('/help', GUEST)

    expect(screen.getByRole('heading', { level: 1, name: 'Довідка' })).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Як створити проєкт?' }),
    ).toHaveAttribute('href', '/help/projects')
    expect(
      screen.getByRole('link', { name: 'Як запросити людей?' }),
    ).toHaveAttribute('href', '/help/start')
    expect(
      screen.getByRole('link', { name: 'Чим гість відрізняється від учасника?' }),
    ).toHaveAttribute('href', '/help/workspaces')
    expect(
      screen.getByRole('link', { name: 'Як перенести картку з клавіатури?' }),
    ).toHaveAttribute('href', '/help/board')
    expect(
      screen.getByRole('link', { name: /Початок роботи/, description: undefined }),
    ).toBeVisible()
  })

  test.each([
    ['start', 'Початок роботи'],
    ['workspaces', 'Простори і ролі'],
    ['projects', 'Проєкти і статуси'],
    ['board', 'Дошка'],
    ['tasks', 'Задачі'],
    ['shortcuts', 'Гарячі клавіші'],
    ['accessibility', 'Доступність'],
  ])('opens the section %s under one heading', async (id, title) => {
    await renderRoute(`/help/${id}`, GUEST)

    expect(
      await screen.findByRole('heading', { level: 1, name: title }),
    ).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0)
    expect(
      sidebar().getByRole('link', { name: title, hidden: true }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('shows the live list of shortcuts under the text of the shortcuts section', async () => {
    await renderRoute('/help/shortcuts', GUEST)

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Навігація' }),
    ).toBeVisible()
    expect(screen.getByText('Нова задача')).toBeVisible()
    expect(screen.getByText('Показати гарячі клавіші')).toBeVisible()
  })

  test('shows no shortcuts list in the other sections', async () => {
    await renderRoute('/help/board', GUEST)

    await screen.findByRole('heading', { level: 1, name: 'Дошка' })

    expect(screen.queryByRole('heading', { level: 3, name: 'Навігація' })).toBeNull()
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

    test('finds the section that answers a question about guests', async () => {
      await renderRoute('/help/start', GUEST)

      fillField('Пошук у довідці', 'гість')

      await waitFor(() => {
        expect(
          sidebar().getAllByText(/^гість$/i, { selector: 'mark' }),
        ).toHaveLength(2)
      })
      expect(
        sidebar().getByRole('link', { name: /Простори і ролі/, hidden: true }),
      ).toBeInTheDocument()
      expect(
        sidebar().queryByRole('link', { name: /Дошка/, hidden: true }),
      ).toBeNull()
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
      await renderRoute('/help/start?searchTerm=клавіатур', GUEST)

      expect(screen.getByLabelText('Пошук у довідці')).toHaveValue('клавіатур')
      expect(
        sidebar().getAllByText('клавіатур', { selector: 'mark' }).length,
      ).toBeGreaterThan(0)
    })
  })

  test('shows the not-found page for an unknown section, inside the layout', async () => {
    await renderRoute('/help/nope', GUEST)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Мова та вигляд' }),
    ).toBeInTheDocument()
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
