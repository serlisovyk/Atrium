import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { ROUTES } from '@shared/config'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
} from '@features/projects/testing'
import { FOOTER_TASK, PICTURE_ATTACHMENT, TASKS } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { MY_TASKS, UNSTARTED_MY_TASK, stubMyTasksApi } from '../../testing'

const MY_TASKS_URL = '/workspaces/ada-lab/my-tasks'

const MY_TASKS_PATH = '/api/v1/workspaces/ada-lab/my-tasks'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const PROJECTS = [PROJECT, SECOND_PROJECT, ARCHIVED_PROJECT]

function joinOf(projectId: string) {
  return [SOCKET_EVENT.JOIN_PROJECT, { projectId }]
}

function taskEvent(projectId: string, originId: string | null = OTHER_TAB_ID) {
  return { originId, projectId, task: FOOTER_TASK }
}

async function openPage() {
  const api = stubMyTasksApi(WORKSPACE, PROJECTS, {
    myTasks: MY_TASKS,
    tasks: TASKS,
  })

  const rendered = await renderRoute(MY_TASKS_URL)

  await screen.findByRole('region', { name: 'В роботі' })

  act(() => fakeSocket.serverConnects())

  return { ...api, ...rendered }
}

beforeEach(() => stubMatchMedia(true))

describe('useMyTasksRealtime', () => {
  test('joins the room of every active project, not an archived one', async () => {
    await openPage()

    await waitFor(() => {
      expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(PROJECT.id))
    })
    expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(SECOND_PROJECT.id))
    expect(fakeSocket.emit).not.toHaveBeenCalledWith(...joinOf(ARCHIVED_PROJECT.id))
  })

  test('leaves the rooms when the page is left', async () => {
    const { router } = await openPage()

    await waitFor(() => {
      expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(PROJECT.id))
    })

    fakeSocket.emit.mockClear()

    await act(() => {
      return router.navigate({ to: ROUTES.WORKSPACE, params: { slug: 'ada-lab' } })
    })

    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.LEAVE_PROJECT, {
      projectId: PROJECT.id,
    })
    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.LEAVE_PROJECT, {
      projectId: SECOND_PROJECT.id,
    })
  })

  test.each([PROJECT, SECOND_PROJECT])(
    'shows a change another tab made to a task of $name, without a reload',
    async (project) => {
      const { setMyTasks } = await openPage()

      setMyTasks([UNSTARTED_MY_TASK])

      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, taskEvent(project.id))
      })

      await waitFor(() =>
        expect(screen.queryByRole('region', { name: 'В роботі' })).toBeNull(),
      )
      expect(screen.getByRole('region', { name: 'Не розпочаті' })).toBeVisible()
    },
  )

  test.each([
    [SOCKET_EVENT.TASK_CREATED, { task: FOOTER_TASK }],
    [SOCKET_EVENT.TASK_UPDATED, { task: FOOTER_TASK }],
    [SOCKET_EVENT.TASK_DELETED, { taskId: FOOTER_TASK.id, subtaskIds: [] }],
    [
      SOCKET_EVENT.ATTACHMENT_ADDED,
      { taskId: FOOTER_TASK.id, attachment: PICTURE_ATTACHMENT },
    ],
    [
      SOCKET_EVENT.ATTACHMENT_REMOVED,
      { taskId: FOOTER_TASK.id, attachmentId: PICTURE_ATTACHMENT.id },
    ],
  ])('refetches the tasks on %s', async (event, data) => {
    const { fetchMock } = await openPage()

    const before = countRequests(fetchMock, MY_TASKS_PATH)

    act(() => {
      fakeSocket.serverEmits(event, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        ...data,
      })
    })

    await screen.findByRole('region', { name: 'В роботі' })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, MY_TASKS_PATH)).toBe(before + 1)
  })

  test('does not ask again for the echo of its own change', async () => {
    const { fetchMock } = await openPage()

    const before = countRequests(fetchMock, MY_TASKS_PATH)

    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TASK_UPDATED,
        taskEvent(PROJECT.id, TAB_ID),
      )
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, MY_TASKS_PATH)).toBe(before)
  })
})
