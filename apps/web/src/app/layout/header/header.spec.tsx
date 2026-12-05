import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { answerWorkspaces } from '@shared/testing/answer-workspaces'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SECOND_WORKSPACE, WORKSPACE } from '@shared/testing/workspace.fixture'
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
  test('holds the menu button, the workspace, language, theme and user menus', async () => {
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
    expect(await screen.findByRole('button', { name: 'Ada' })).toBeInTheDocument()
  })

  test('has no menu button without a sidebar', async () => {
    stubApi()

    await renderWithRouter(
      <Header
        hasSidebar={false}
        sidebarId="sidebar"
        isSidebarOpen={false}
        onMenuClick={() => undefined}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Меню' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Мова' })).toBeInTheDocument()
  })

  describe('workspace switcher', () => {
    test('shows the name of the open workspace and marks it in the list', async () => {
      stubApi()

      await renderRoute('/w/study-group')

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

      const { router } = await renderRoute('/w/ada-lab')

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
      expect(router.state.location.pathname).toBe('/w/study-group')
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

      const { router } = await renderRoute('/w/ada-lab')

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
      expect(router.state.location.pathname).toBe('/w/nova')
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })

      expect(
        screen.getByRole('menuitemradio', { name: 'Нова', hidden: true }),
      ).toHaveAttribute('aria-checked', 'true')
    })
  })
})
