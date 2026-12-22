import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import {
  SECOND_WORKSPACE,
  WORKSPACE,
  answerWorkspaces,
} from '@features/workspaces/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
import {
  buildNotification,
  createNotificationsApi,
} from '@features/notifications/testing'
import { resetSearchStore } from '@features/search/testing'
import { useRealtimeStore } from '@shared/realtime'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { Header } from './header'

const WORKSPACES_PATH = '/api/v1/workspaces'

const CREATED: Workspace = { ...WORKSPACE, name: 'Нова', slug: 'nova' }

function stubApi(workspaces: Workspace[] = [WORKSPACE, SECOND_WORKSPACE]) {
  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)
    const isCreate = request.method === 'POST' && pathname === WORKSPACES_PATH

    if (isCreate) {
      workspaces.push(CREATED)

      return Response.json({ workspace: CREATED }, { status: 201 })
    }

    return answerWorkspaces(request, workspaces) ?? Response.json(AUTH_RESPONSE)
  })
}

describe('Header', () => {
  test('holds the menu button, the workspace, language, theme and accessibility controls and the user link', async () => {
    stubMatchMedia(true)
    stubApi()

    await renderWithRouter(
      <Header
        hasSidebar
        sidebarId="sidebar"
        isSidebarOpen={false}
        onMenuClick={() => undefined}
      />,
    )

    expect(screen.getByRole('button', { name: 'Меню' })).toHaveAttribute(
      'aria-controls',
      'sidebar',
    )
    expect(screen.getByRole('button', { name: 'Простори' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Доступність' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Ada' })).toHaveAttribute(
      'href',
      '/account',
    )
    expect(screen.queryByRole('button', { name: 'Ada' })).not.toBeInTheDocument()
  })

  test('holds a link to the help before the language menu', async () => {
    stubMatchMedia(true)
    stubApi()

    await renderWithRouter(<Header />)

    const help = screen.getByRole('link', { name: 'Довідка' })
    const language = screen.getByRole('button', { name: 'Мова' })

    expect(help).toHaveAttribute('href', '/help')
    expect(help.compareDocumentPosition(language)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  test('shows the lost connection before the language and theme buttons, and only while it is lost', async () => {
    stubMatchMedia(true)
    stubApi()

    await renderWithRouter(<Header />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => useRealtimeStore.getState().setOffline(true))

    const status = screen.getByRole('status')
    const language = screen.getByRole('button', { name: 'Мова' })

    expect(status).toHaveTextContent("Немає з'єднання")
    expect(status.compareDocumentPosition(language)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )

    act(() => useRealtimeStore.getState().setOffline(false))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('has no menu button without a sidebar', async () => {
    stubApi()

    await renderWithRouter(<Header />)

    expect(screen.queryByRole('button', { name: 'Меню' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Мова та вигляд' }),
    ).toBeInTheDocument()
  })

  test('gathers the language, the theme and the accessibility in one menu below the desktop width', async () => {
    stubApi()

    await renderWithRouter(<Header />)

    expect(
      screen.getByRole('button', { name: 'Мова та вигляд' }),
    ).toBeInTheDocument()

    for (const name of ['Мова', 'Тема', 'Доступність']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }
  })

  test('swaps the menu for the separate buttons when the window reaches the desktop width', async () => {
    const media = stubMatchMedia(false)

    stubApi()

    await renderWithRouter(<Header />)

    act(() => media.emitChange(true))

    expect(screen.getByRole('button', { name: 'Тема' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Мова та вигляд' }),
    ).not.toBeInTheDocument()
  })

  test('gives the buttons whose labels can give way a tooltip with their name', async () => {
    stubMatchMedia(true)
    stubApi()

    await renderWithRouter(<Header />)

    const tooltips = screen.getAllByRole('tooltip', { hidden: true })

    expect(tooltips.map((tooltip) => tooltip.textContent)).toEqual([
      'Довідка',
      'Мова',
      'Тема',
      'Доступність',
    ])
  })

  describe('search button', () => {
    beforeEach(() => stubMatchMedia(true))

    afterEach(resetSearchStore)

    test('shows the key and opens the search palette inside a workspace', async () => {
      stubApi()

      await renderRoute('/workspaces/ada-lab')

      const button = await screen.findByRole('button', { name: 'Пошук' })

      expect(button).toHaveTextContent('Ctrl+K')

      fireEvent.click(button)

      const dialog = await screen.findByRole('dialog', { name: 'Пошук' })

      expect(dialog).toBeInTheDocument()

      fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
    })

    test('comes before the help link', async () => {
      stubApi()

      await renderRoute('/workspaces/ada-lab')

      const button = await screen.findByRole('button', { name: 'Пошук' })

      expect(
        button.compareDocumentPosition(
          screen.getByRole('link', { name: 'Довідка' }),
        ),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })

    test('is not in the header below the desktop width, the mobile menu has it', async () => {
      stubMatchMedia(false)
      stubApi()

      await renderRoute('/workspaces/ada-lab')

      await screen.findByRole('link', { name: 'Ada' })

      expect(
        within(screen.getByRole('banner')).queryByRole('button', { name: 'Пошук' }),
      ).not.toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Пошук', hidden: true }),
      ).toBeInTheDocument()
    })

    test('opens from the mobile menu, which closes', async () => {
      stubMatchMedia(false)
      stubApi()

      await renderRoute('/workspaces/ada-lab')

      const menuButton = await screen.findByRole('button', { name: 'Меню' })

      fireEvent.click(menuButton)
      fireEvent.click(screen.getByRole('button', { name: 'Пошук', hidden: true }))

      expect(
        await screen.findByRole('dialog', { name: 'Пошук' }),
      ).toBeInTheDocument()

      expect(screen.getByRole('navigation', { hidden: true })).not.toHaveAttribute(
        'data-popover-open',
      )
    })

    test('is not there outside a workspace', async () => {
      stubApi()

      await renderRoute('/account')

      await screen.findByRole('link', { name: 'Ada' })

      expect(screen.queryByRole('button', { name: 'Пошук' })).not.toBeInTheDocument()
    })
  })

  describe('workspace switcher', () => {
    test('shows the name of the open workspace and marks it in the list', async () => {
      stubApi()

      await renderRoute('/workspaces/study-group')

      const trigger = screen.getByRole('button', { name: /^Простори/ })

      expect(await within(trigger).findByText('Study Group')).toBeInTheDocument()
      expect(trigger).toHaveAccessibleName('Простори: Study Group')
      expect(
        screen.getByRole('menuitemradio', { name: 'Study Group', hidden: true }),
      ).toHaveAttribute('aria-checked', 'true')
      expect(
        screen.getByRole('menuitemradio', { name: 'Ada Lab', hidden: true }),
      ).toHaveAttribute('aria-checked', 'false')
    })

    test('opens the workspace that is chosen', async () => {
      const fetchMock = stubApi()

      const { router } = await renderRoute('/workspaces/ada-lab')

      fireEvent.click(
        await screen.findByRole('menuitemradio', {
          name: 'Study Group',
          hidden: true,
        }),
      )

      expect(
        await within(screen.getByRole('button', { name: /^Простори/ })).findByText(
          'Study Group',
        ),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/workspaces/study-group')
      expect(countRequests(fetchMock, `${WORKSPACES_PATH}/study-group`)).toBe(1)
      expect(
        screen.getByRole('menuitemradio', { name: 'Study Group', hidden: true }),
      ).toHaveAttribute('aria-checked', 'true')
    })

    test('shows no name next to the icon without an open workspace', async () => {
      stubApi([])

      await renderRoute('/')

      const trigger = screen.getByRole('button', { name: 'Простори' })

      expect(trigger).toHaveTextContent('')
      expect(
        await screen.findByRole('menuitem', {
          name: 'Створити простір',
          hidden: true,
        }),
      ).toBeInTheDocument()
    })

    test('creates a workspace in the dialog, opens it and closes the dialog', async () => {
      stubApi()

      const { router } = await renderRoute('/workspaces/ada-lab')

      fireEvent.click(
        await screen.findByRole('menuitem', {
          name: 'Створити простір',
          hidden: true,
        }),
      )

      fillField('Назва', 'Нова')
      fireEvent.click(screen.getByRole('button', { name: 'Створити' }))

      expect(
        await within(screen.getByRole('button', { name: /^Простори/ })).findByText(
          'Нова',
        ),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/workspaces/nova')
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })

      expect(
        screen.getByRole('menuitemradio', { name: 'Нова', hidden: true }),
      ).toHaveAttribute('aria-checked', 'true')
    })
  })

  describe('notification bell', () => {
    test('comes before the help link', async () => {
      stubApi()

      await renderWithRouter(<Header />)

      const bell = await screen.findByRole('button', { name: 'Сповіщення' })

      expect(
        bell.compareDocumentPosition(screen.getByRole('link', { name: 'Довідка' })),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    })

    test('opens the task of a notification and counts one less', async () => {
      const notifications = createNotificationsApi([
        buildNotification(1),
        buildNotification(2),
      ])

      stubFetchHandler((request) => {
        return (
          notifications.answer(request) ??
          answerWorkspaces(request, [WORKSPACE]) ??
          Response.json(AUTH_RESPONSE)
        )
      })

      const { router } = await renderRoute('/workspaces/ada-lab')

      fireEvent.click(
        await screen.findByRole('button', { name: 'Сповіщення, 2 непрочитані' }),
      )

      const [row] = await screen.findAllByRole('link', {
        name: /Вас призначено на WEB-12/,
      })

      fireEvent.click(row ?? document.body)

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(
          '/workspaces/ada-lab/projects/WEB/tasks/12',
        )
      })
      expect(
        await screen.findByRole('button', { name: 'Сповіщення, 1 непрочитане' }),
      ).toBeInTheDocument()
    })
  })
})
