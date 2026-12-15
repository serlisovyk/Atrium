import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import {
  SECOND_WORKSPACE,
  WORKSPACE,
  answerWorkspaces,
} from '@features/workspaces/testing'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { useRealtimeStore } from '@shared/realtime'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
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
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
  })

  describe('workspace switcher', () => {
    test('shows the name of the open workspace and marks it in the list', async () => {
      stubApi()

      await renderRoute('/workspaces/study-group')

      const trigger = screen.getByRole('button', { name: 'Простори' })

      expect(await within(trigger).findByText('Study Group')).toBeInTheDocument()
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
        await within(screen.getByRole('button', { name: 'Простори' })).findByText(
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
        await within(screen.getByRole('button', { name: 'Простори' })).findByText(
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
})
