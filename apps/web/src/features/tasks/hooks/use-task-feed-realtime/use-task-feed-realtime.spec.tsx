import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type TaskFeedItem } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  FEED,
  FEED_GRACE,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  OTHER_COMMENT,
  TASKS,
  TODO_STATUS,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const FEED_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/feed'

const FEED_LOAD_TIMEOUT = 3_000

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const NEW_COMMENT: TaskFeedItem = {
  kind: 'comment',
  id: 'd0000000-0000-4000-8000-000000000020',
  createdAt: '2026-12-09T11:00:00.000Z',
  editedAt: null,
  author: FEED_GRACE,
  body: 'A note from another tab',
}

const MOVED_EVENT: TaskFeedItem = {
  kind: 'event',
  id: 'd0000000-0000-4000-8000-000000000021',
  createdAt: '2026-12-09T11:30:00.000Z',
  actor: FEED_GRACE,
  type: 'status_changed',
  before: { category: TODO_STATUS.category, status: TODO_STATUS },
  after: { category: IN_PROGRESS_STATUS.category, status: IN_PROGRESS_STATUS },
}

function commentEvent(originId: string | null, taskId = FOOTER_TASK.id) {
  return {
    originId,
    projectId: PROJECT.id,
    taskId,
    comment: {
      id: NEW_COMMENT.id,
      taskId,
      authorId: FEED_GRACE.id,
      body: 'A note from another tab',
      createdAt: NEW_COMMENT.createdAt,
      editedAt: null,
    },
  }
}

async function openFeed() {
  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS, feed: FEED })

  const result = await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByText('Please add a test', {}, { timeout: FEED_LOAD_TIMEOUT })

  act(() => fakeSocket.serverConnects())

  return { ...api, ...result, dialog }
}

describe('useTaskFeedRealtime', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows a comment another tab wrote, without a reload', async () => {
    const { dialog, setFeed } = await openFeed()

    setFeed([...FEED, NEW_COMMENT])
    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.COMMENT_CREATED,
        commentEvent(OTHER_TAB_ID),
      )
    })

    expect(await dialog.findByText('A note from another tab')).toBeVisible()
  })

  test('shows a comment another tab changed', async () => {
    const { dialog, setFeed } = await openFeed()

    const edited = { ...OTHER_COMMENT, body: 'Please add two tests' }

    setFeed([...FEED.filter(({ id }) => id !== OTHER_COMMENT.id), edited])
    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.COMMENT_UPDATED,
        commentEvent(OTHER_TAB_ID),
      )
    })

    expect(await dialog.findByText('Please add two tests')).toBeVisible()
    expect(dialog.queryByText('Please add a test')).not.toBeInTheDocument()
  })

  test('drops a comment another tab deleted', async () => {
    const { dialog, setFeed } = await openFeed()

    setFeed(FEED.filter(({ id }) => id !== OTHER_COMMENT.id))
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.COMMENT_DELETED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        taskId: FOOTER_TASK.id,
        commentId: OTHER_COMMENT.id,
      })
    })

    await waitFor(() =>
      expect(dialog.queryByText('Please add a test')).not.toBeInTheDocument(),
    )
  })

  test('shows the row of a change of the task made in another tab', async () => {
    const { dialog, setFeed } = await openFeed()

    setFeed([...FEED, MOVED_EVENT])
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        task: { ...FOOTER_TASK, statusId: IN_PROGRESS_STATUS.id },
      })
    })

    await waitFor(() =>
      expect(
        dialog.getAllByText('змінено статус: To do → In progress'),
      ).toHaveLength(2),
    )
  })

  test('does not ask again for a comment of another task', async () => {
    const { dialog, fetchMock } = await openFeed()

    const before = countRequests(fetchMock, FEED_PATH)

    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.COMMENT_CREATED,
        commentEvent(OTHER_TAB_ID, CONTACT_TASK.id),
      )
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, FEED_PATH)).toBe(before)
    expect(dialog.getByText('Please add a test')).toBeVisible()
  })

  test('does not ask again for the echo of its own comment', async () => {
    const { fetchMock } = await openFeed()

    const before = countRequests(fetchMock, FEED_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.COMMENT_CREATED, commentEvent(TAB_ID))
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, FEED_PATH)).toBe(before)
  })
})
