import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { useToastStore } from '@shared/toast'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { FIRST_SPRINT, stubSprintsApi } from '@features/sprints/testing'
import {
  BACKLOG_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  PICTURE_ATTACHMENT,
  stubTasksApi,
  TRASHED_CONTACT,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'
const BOARD_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/board'
const TRASH_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/trash'
const STATUSES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/statuses'
const SPRINTS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/sprints'
const PROJECTS_URL = '/workspaces/ada-lab/projects'
const PROJECTS_PATH = '/api/v1/workspaces/ada-lab/projects'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const MOVED_TASK = { ...FOOTER_TASK, statusId: IN_PROGRESS_STATUS.id }

function taskMoved(originId: string | null, projectId = PROJECT.id) {
  return {
    originId,
    projectId,
    task: MOVED_TASK,
    beforeId: null,
    afterId: null,
  }
}

async function findColumn(name: string) {
  const heading = await screen.findByRole('heading', { level: 2, name })

  const column = heading.closest('section')

  if (!column) throw new Error(`No column ${name}`)

  return within(column)
}

async function openBoard() {
  const api = stubTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT], {
    tasks: [FOOTER_TASK],
  })

  const rendered = await renderRoute(PROJECT_URL)

  const todo = await findColumn('To do')

  await todo.findByText(FOOTER_TASK.title)

  act(() => fakeSocket.serverConnects())

  return { ...api, ...rendered }
}

beforeEach(() => stubMatchMedia(true))

afterEach(() => useToastStore.getState().close())

describe('useProjectRealtime', () => {
  test('joins the room of the open project, again after a reconnect', async () => {
    await openBoard()

    const join = [SOCKET_EVENT.JOIN_PROJECT, { projectId: PROJECT.id }]

    expect(fakeSocket.emit).toHaveBeenCalledWith(...join)

    act(() => fakeSocket.serverDisconnects())
    act(() => fakeSocket.serverConnects())

    expect(
      fakeSocket.emit.mock.calls.filter(([event]) => event === join[0]),
    ).toHaveLength(2)
  })

  test('shows a card another tab moved, without a reload', async () => {
    const { replaceTask } = await openBoard()

    replaceTask(MOVED_TASK)
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_MOVED, taskMoved(OTHER_TAB_ID))
    })

    const inProgress = await findColumn('In progress')

    expect(await inProgress.findByText(FOOTER_TASK.title)).toBeVisible()
    expect(
      (await findColumn('To do')).queryByText(FOOTER_TASK.title),
    ).not.toBeInTheDocument()
  })

  test('changes the count of a card when another tab adds a file', async () => {
    const { replaceTask } = await openBoard()

    replaceTask({ ...FOOTER_TASK, attachmentCount: 1 })
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ATTACHMENT_ADDED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        taskId: FOOTER_TASK.id,
        attachment: PICTURE_ATTACHMENT,
      })
    })

    expect(
      await (await findColumn('To do')).findByText('1 вкладення'),
    ).toBeInTheDocument()
  })

  test('does not ask again for the echo of its own change', async () => {
    const { fetchMock } = await openBoard()

    const before = countRequests(fetchMock, BOARD_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_MOVED, taskMoved(TAB_ID))
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, BOARD_PATH)).toBe(before)
  })

  test('ignores the events of another project', async () => {
    const { fetchMock } = await openBoard()

    const before = countRequests(fetchMock, BOARD_PATH)

    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TASK_MOVED,
        taskMoved(OTHER_TAB_ID, SECOND_PROJECT.id),
      )
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, BOARD_PATH)).toBe(before)
  })

  test.each([
    [SOCKET_EVENT.TASK_CREATED, { task: FOOTER_TASK }],
    [SOCKET_EVENT.TASK_UPDATED, { task: FOOTER_TASK }],
    [SOCKET_EVENT.TASK_DELETED, { taskId: FOOTER_TASK.id, subtaskIds: [] }],
    [SOCKET_EVENT.TASK_RESTORED, { task: FOOTER_TASK }],
    [SOCKET_EVENT.STATUS_CREATED, { status: BACKLOG_STATUS }],
    [SOCKET_EVENT.STATUS_UPDATED, { status: BACKLOG_STATUS }],
    [SOCKET_EVENT.STATUS_MOVED, { status: BACKLOG_STATUS, afterId: null }],
    [SOCKET_EVENT.STATUS_DELETED, { statusId: BACKLOG_STATUS.id, moveTo: null }],
    [SOCKET_EVENT.PROJECT_RESYNC, {}],
    [
      SOCKET_EVENT.ATTACHMENT_ADDED,
      { taskId: FOOTER_TASK.id, attachment: PICTURE_ATTACHMENT },
    ],
    [
      SOCKET_EVENT.ATTACHMENT_REMOVED,
      { taskId: FOOTER_TASK.id, attachmentId: PICTURE_ATTACHMENT.id },
    ],
  ])('refetches the board and the statuses on %s', async (event, data) => {
    const { fetchMock } = await openBoard()

    const boards = countRequests(fetchMock, BOARD_PATH)
    const statuses = countRequests(fetchMock, STATUSES_PATH)

    act(() => {
      fakeSocket.serverEmits(event, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        ...data,
      })
    })

    await waitFor(() => {
      expect(countRequests(fetchMock, BOARD_PATH)).toBeGreaterThan(boards)
    })
    expect(countRequests(fetchMock, STATUSES_PATH)).toBeGreaterThanOrEqual(statuses)
  })

  test.each([
    [SOCKET_EVENT.SPRINT_CREATED, { sprint: FIRST_SPRINT }],
    [SOCKET_EVENT.SPRINT_UPDATED, { sprint: FIRST_SPRINT }],
    [SOCKET_EVENT.SPRINT_DELETED, { sprintId: FIRST_SPRINT.id }],
  ])('refetches the sprints on %s', async (event, data) => {
    const api = stubSprintsApi(WORKSPACE, [{ ...PROJECT, sprintsEnabled: true }], {
      tasks: [FOOTER_TASK],
    })

    await renderRoute(`${PROJECT_URL}?view=backlog`)

    await screen.findByRole('heading', { level: 2, name: 'Беклог' })

    act(() => fakeSocket.serverConnects())

    const before = countRequests(api.fetchMock, SPRINTS_PATH)

    act(() => {
      fakeSocket.serverEmits(event, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        ...data,
      })
    })

    await waitFor(() => {
      expect(countRequests(api.fetchMock, SPRINTS_PATH)).toBeGreaterThan(before)
    })
  })

  test('refetches the trash on its own event and on the ones that move a task in or out', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], {
      tasks: [FOOTER_TASK],
      trash: [TRASHED_CONTACT],
    })

    await renderRoute(`${PROJECT_URL}/trash`)
    await screen.findByText(TRASHED_CONTACT.key)
    act(() => fakeSocket.serverConnects())

    const events = [
      [SOCKET_EVENT.TRASH_CHANGED, {}],
      [SOCKET_EVENT.TASK_DELETED, { taskId: FOOTER_TASK.id, subtaskIds: [] }],
      [SOCKET_EVENT.TASK_RESTORED, { task: FOOTER_TASK }],
    ] as const

    for (const [event, data] of events) {
      const before = countRequests(api.fetchMock, TRASH_PATH)

      act(() => {
        fakeSocket.serverEmits(event, {
          originId: OTHER_TAB_ID,
          projectId: PROJECT.id,
          ...data,
        })
      })

      await waitFor(() => {
        expect(countRequests(api.fetchMock, TRASH_PATH)).toBeGreaterThan(before)
      })
    }
  })

  test('does not refetch the board on an event of the trash alone', async () => {
    const { fetchMock } = await openBoard()

    const boards = countRequests(fetchMock, BOARD_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TRASH_CHANGED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
      })
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, BOARD_PATH)).toBe(boards)
  })

  test('ignores comment events', async () => {
    const { fetchMock } = await openBoard()

    const before = fetchMock.mock.calls.length

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.COMMENT_CREATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
      })
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(fetchMock.mock.calls).toHaveLength(before)
  })

  test('leaves for the project list with a toast when the access to the open project is revoked', async () => {
    const { router } = await openBoard()

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: WORKSPACE.id,
        projectId: PROJECT.id,
      })
    })

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(PROJECTS_URL)
    })

    expect(useToastStore.getState().message).toBe(
      'Ви більше не маєте доступу до цього проєкту',
    )
  })

  test('stays in the workspace when the open project is deleted: the project list, not the exit', async () => {
    const { router, fetchMock } = await openBoard()

    const answer = fetchMock.getMockImplementation()

    fetchMock.mockImplementation((request) => {
      const { pathname } = new URL(request.url)

      if (pathname.startsWith(`${PROJECTS_PATH}/WEB`)) {
        return Promise.resolve(errorResponse(404, 'NOT_FOUND'))
      }

      return answer?.(request) ?? Promise.reject(new Error('no answer'))
    })

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_DELETED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
      })
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: WORKSPACE.id,
        projectId: PROJECT.id,
      })
    })

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(PROJECTS_URL)
    })
    await act(async () => {
      await Promise.resolve()
    })

    expect(router.state.location.pathname).toBe(PROJECTS_URL)
    expect(useToastStore.getState().message).toBe(
      'Ви більше не маєте доступу до цього проєкту',
    )
  })

  test('shows no toast to the tab that deletes the project itself', async () => {
    const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT, SECOND_PROJECT])

    const { promise: gate, resolve: release } = Promise.withResolvers<undefined>()
    const answer = fetchMock.getMockImplementation()

    fetchMock.mockImplementation(async (request) => {
      if (request.method === 'DELETE') await gate

      return answer?.(request) ?? Promise.reject(new Error('no answer'))
    })

    const { router } = await renderRoute(`${PROJECT_URL}/settings/danger`)

    act(() => fakeSocket.serverConnects())

    fireEvent.click(await screen.findByRole('button', { name: 'Видалити проєкт' }))
    fillField('Ключ проєкту', 'WEB')
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Видалити',
      }),
    )

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([{ method }]) => method === 'DELETE')).toBe(
        true,
      )
    })

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: WORKSPACE.id,
        projectId: PROJECT.id,
      })
    })
    release(undefined)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(PROJECTS_URL)
    })

    expect(useToastStore.getState().message).toBeNull()
  })

  test('stays on the project when the revoked access was to another one', async () => {
    const { router } = await openBoard()

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.ACCESS_REVOKED, {
        workspaceId: WORKSPACE.id,
        projectId: SECOND_PROJECT.id,
      })
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(router.state.location.pathname).toBe(PROJECT_URL)
  })
})
