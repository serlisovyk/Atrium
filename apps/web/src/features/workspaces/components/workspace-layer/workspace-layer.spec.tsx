import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { API_QUERY_KEYS } from '@shared/config'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { refocusWindow } from '@shared/testing/refocus-window'
import { useToastStore } from '@shared/toast'
import { stubWorkspaceSettingsApi } from '@features/workspaces/testing'

const LOST_MESSAGE = 'Вас більше немає в цьому просторі'

afterEach(() => {
  vi.useRealTimers()
  useToastStore.getState().close()
})

const LIST_DELAY_MS = 50

function delayWorkspaceList(
  fetchMock: ReturnType<typeof stubWorkspaceSettingsApi>['fetchMock'],
) {
  const answer = fetchMock.getMockImplementation()

  fetchMock.mockImplementation(async (request) => {
    if (new URL(request.url).pathname === '/api/v1/workspaces') {
      await new Promise((resolve) => setTimeout(resolve, LIST_DELAY_MS))
    }

    return answer?.(request) ?? Promise.reject(new Error('no answer'))
  })
}

describe('WorkspaceLayer', () => {
  test('sends a member to the create screen with a toast when the workspace is gone and none is left', async () => {
    const { removeWorkspace } = stubWorkspaceSettingsApi({ otherWorkspaces: [] })

    const { router } = await renderRoute('/workspaces/ada-lab')

    await screen.findByRole('heading', { level: 1, name: 'Огляд' })

    removeWorkspace('ada-lab')
    await refocusWindow()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Створіть простір' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('status')).toHaveTextContent(LOST_MESSAGE)
  })

  test('opens another workspace with a toast and drops the lost one from the switcher', async () => {
    const { removeWorkspace } = stubWorkspaceSettingsApi()

    const { router } = await renderRoute('/workspaces/ada-lab')

    await screen.findByRole('heading', { level: 1, name: 'Огляд' })

    removeWorkspace('ada-lab')
    await refocusWindow()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/workspaces/study-group')
    })

    expect(await screen.findByText(LOST_MESSAGE)).toBeVisible()
    expect(
      screen.queryByRole('menuitemradio', { name: 'Ada Lab', hidden: true }),
    ).toBeNull()
  })

  test('stays when a resource nested under the workspace answers not found', async () => {
    const { fetchMock } = stubWorkspaceSettingsApi({ otherWorkspaces: [] })

    const { router } = await renderRoute('/workspaces/ada-lab/members')

    await screen.findByRole('heading', { level: 1, name: 'Учасники' })

    const answer = fetchMock.getMockImplementation()

    fetchMock.mockImplementation((request) => {
      if (new URL(request.url).pathname.endsWith('/members')) {
        return Promise.resolve(errorResponse(404, 'NOT_FOUND'))
      }

      return answer?.(request) ?? Promise.reject(new Error('no answer'))
    })
    await refocusWindow()

    await waitFor(() => {
      const paths = fetchMock.mock.calls.map(
        ([request]) => new URL(request.url).pathname,
      )

      expect(
        paths.filter((path) => path.endsWith('/members')).length,
      ).toBeGreaterThan(1)
    })

    expect(router.state.location.pathname).toBe('/workspaces/ada-lab/members')
    expect(screen.queryByText(LOST_MESSAGE)).toBeNull()
  })

  test('stays in the workspace when a refetch fails with a server error', async () => {
    const { fetchMock } = stubWorkspaceSettingsApi()

    const { router } = await renderRoute('/workspaces/ada-lab')

    await screen.findByRole('heading', { level: 1, name: 'Огляд' })

    fetchMock.mockImplementation(() =>
      Promise.resolve(errorResponse(500, 'INTERNAL')),
    )
    await refocusWindow()

    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(3))

    expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
    expect(screen.queryByRole('status')).toBeNull()
  })

  test('calls the router once when several resources of the workspace are not found', async () => {
    const { removeWorkspace } = stubWorkspaceSettingsApi({ otherWorkspaces: [] })

    const { router } = await renderRoute('/workspaces/ada-lab')

    await screen.findByRole('heading', { level: 1, name: 'Огляд' })

    const navigate = vi.spyOn(router, 'navigate')

    removeWorkspace('ada-lab')
    await refocusWindow()

    await screen.findByRole('heading', { level: 1, name: 'Створіть простір' })

    const homeCalls = navigate.mock.calls.filter(([options]) => options.to === '/')

    expect(homeCalls).toHaveLength(1)
  })

  test('shows no toast and asks nothing about the deleted workspace after deleting it', async () => {
    const { fetchMock } = stubWorkspaceSettingsApi({ otherWorkspaces: [] })

    delayWorkspaceList(fetchMock)

    const { queryClient } = await renderRoute('/workspaces/ada-lab/settings')

    fireEvent.click(await screen.findByRole('button', { name: 'Видалити простір' }))
    fillField('Назва простору', 'Ada Lab')
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Видалити',
      }),
    )

    await screen.findByRole('heading', { level: 1, name: 'Створіть простір' })

    const requests = fetchMock.mock.calls.map(([request]) => request)
    const deleteIndex = requests.findIndex(({ method }) => method === 'DELETE')
    const later = requests.slice(deleteIndex + 1)

    expect(deleteIndex).toBeGreaterThan(-1)
    await waitFor(() => {
      expect(
        queryClient.getQueryData(API_QUERY_KEYS.workspace('ada-lab')),
      ).toBeUndefined()
    })
    expect(later.some(({ url }) => new URL(url).pathname.includes('/ada-lab'))).toBe(
      false,
    )
    expect(screen.queryByRole('status')).toBeNull()
  })

  test('shows no toast and stays on the settings after renaming the address', async () => {
    const { fetchMock } = stubWorkspaceSettingsApi()

    delayWorkspaceList(fetchMock)

    const { router, queryClient } = await renderRoute('/workspaces/ada-lab/settings')

    await screen.findByLabelText('Адреса')

    fillField('Адреса', 'ada-research')
    fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        '/workspaces/ada-research/settings',
      )
    })

    expect(await screen.findByLabelText('Адреса')).toHaveValue('ada-research')

    const requests = fetchMock.mock.calls.map(([request]) => request)
    const patchIndex = requests.findIndex(({ method }) => method === 'PATCH')
    const later = requests.slice(patchIndex + 1)

    expect(later.some(({ url }) => new URL(url).pathname.includes('/ada-lab'))).toBe(
      false,
    )
    await waitFor(() => {
      expect(
        queryClient.getQueryData(API_QUERY_KEYS.workspace('ada-lab')),
      ).toBeUndefined()
    })
    expect(screen.queryByRole('status')).toBeNull()
    expect(router.state.location.pathname).toBe('/workspaces/ada-research/settings')
  })
})
