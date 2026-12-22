import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, workspaceEventSchema, type Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useToastStore } from '@shared/toast'
import { PROJECT, stubProjectsApi } from '@features/projects/testing'
import {
  ICON_URL,
  SECOND_WORKSPACE,
  stubWorkspaceSettingsApi,
  WORKSPACE,
} from '../../testing'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'
const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'
const WORKSPACES_PATH = '/api/v1/workspaces'

afterEach(() => useToastStore.getState().close())

async function openProjects() {
  const api = stubProjectsApi(WORKSPACE, [PROJECT])

  const rendered = await renderRoute('/workspaces/ada-lab/projects')

  await screen.findByRole('heading', { level: 1, name: 'Проєкти' })

  act(() => fakeSocket.serverConnects())

  return { ...api, ...rendered }
}

async function openOverview() {
  const api = stubWorkspaceSettingsApi({ otherWorkspaces: [] })

  const rendered = await renderRoute('/workspaces/ada-lab')

  await screen.findByRole('heading', { level: 1, name: 'Огляд' })

  act(() => fakeSocket.serverConnects())

  return { ...api, ...rendered }
}

function emitProject(event: string, originId: string | null = OTHER_TAB_ID) {
  act(() => {
    fakeSocket.serverEmits(event, { originId, project: PROJECT })
  })
}

function emitWorkspace(
  changes: Partial<Workspace> = {},
  originId: string | null = OTHER_TAB_ID,
) {
  const workspace = workspaceEventSchema.shape.workspace.parse({
    ...WORKSPACE,
    ...changes,
  })

  act(() => {
    fakeSocket.serverEmits(SOCKET_EVENT.WORKSPACE_UPDATED, {
      originId,
      workspace,
    })
  })
}

describe('useWorkspaceRealtime', () => {
  test('shows the new name and icon of the open workspace', async () => {
    const { changeWorkspace } = await openOverview()
    const changes = { name: 'Renamed', iconUrl: ICON_URL }

    changeWorkspace('ada-lab', changes)
    emitWorkspace(changes)

    const summary = await screen.findByRole('region', { name: 'Renamed' })

    expect(summary.querySelector('[role="img"] img')).toHaveAttribute(
      'src',
      ICON_URL,
    )
    await waitFor(() => expect(document.title).toContain('Renamed'))
  })

  test('moves the open page to the new address of the workspace', async () => {
    const { changeWorkspace, fetchMock, router } = await openOverview()
    const changes = { slug: 'ada-works' }

    changeWorkspace('ada-lab', changes)

    const before = countRequests(fetchMock, '/api/v1/workspaces/ada-lab')

    emitWorkspace(changes)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/workspaces/ada-works')
    })
    expect(await screen.findByRole('region', { name: WORKSPACE.name })).toBeVisible()
    expect(countRequests(fetchMock, '/api/v1/workspaces/ada-lab')).toBe(before)
  })

  test('ignores a change of another workspace', async () => {
    const { fetchMock } = await openOverview()

    const before = countRequests(fetchMock, WORKSPACES_PATH)

    emitWorkspace({ id: SECOND_WORKSPACE.id })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, WORKSPACES_PATH)).toBe(before)
  })

  test('joins the room of the open workspace', async () => {
    await openProjects()

    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.JOIN_WORKSPACE, {
      workspaceId: WORKSPACE.id,
    })
  })

  test.each([
    SOCKET_EVENT.PROJECT_CREATED,
    SOCKET_EVENT.PROJECT_UPDATED,
    SOCKET_EVENT.PROJECT_ARCHIVED,
    SOCKET_EVENT.PROJECT_RESTORED,
  ])('refetches the project list on %s', async (event) => {
    const { fetchMock } = await openProjects()

    const before = countRequests(fetchMock, PROJECTS_PATH)

    emitProject(event)

    await waitFor(() => {
      expect(countRequests(fetchMock, PROJECTS_PATH)).toBeGreaterThan(before)
    })
  })

  test('refetches the project list when a project is deleted', async () => {
    const { fetchMock } = await openProjects()

    const before = countRequests(fetchMock, PROJECTS_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_DELETED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
      })
    })

    await waitFor(() => {
      expect(countRequests(fetchMock, PROJECTS_PATH)).toBeGreaterThan(before)
    })
  })

  test('does not ask again for the echo of its own change', async () => {
    const { fetchMock } = await openProjects()

    const before = countRequests(fetchMock, PROJECTS_PATH)

    emitProject(SOCKET_EVENT.PROJECT_CREATED, TAB_ID)

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, PROJECTS_PATH)).toBe(before)
  })

  test('sends the tab to the create screen with a toast when the access to the workspace is revoked', async () => {
    const { removeWorkspace, router } = await openOverview()

    removeWorkspace('ada-lab')
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: WORKSPACE.id,
        projectId: null,
      })
    })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Створіть простір' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Вас більше немає в цьому просторі',
    )
  })

  test('only refreshes the workspace list when the revoked access was to another workspace', async () => {
    const { fetchMock, router } = await openOverview()

    const before = countRequests(fetchMock, WORKSPACES_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: SECOND_WORKSPACE.id,
        projectId: null,
      })
    })

    await waitFor(() => {
      expect(countRequests(fetchMock, WORKSPACES_PATH)).toBeGreaterThan(before)
    })

    expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
