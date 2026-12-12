import { act, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type TimeEntry } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  FOOTER_TASK,
  OTHER_TIME_ENTRY,
  OWN_TIME_ENTRY,
  SUBTASK,
  TASKS,
  stubTasksApi,
  valueOfTerm,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const ENTRIES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/time-entries'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const NEW_ENTRY: TimeEntry = {
  ...OTHER_TIME_ENTRY,
  id: 'f0000000-0000-4000-8000-000000000003',
  minutes: 45,
  note: 'Pairing from another tab',
}

function entryEvent(
  entry: TimeEntry,
  originId: string | null,
  taskId = entry.taskId,
) {
  return { originId, projectId: PROJECT.id, taskId, entry }
}

async function openTime() {
  const api = stubTasksApi(WORKSPACE, [PROJECT], {
    tasks: [...TASKS, SUBTASK],
    timeEntries: [OWN_TIME_ENTRY],
  })

  const result = await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Час' }))

  await section.findByText('Review of the layout')

  act(() => fakeSocket.serverConnects())

  return { ...api, ...result, section }
}

describe('useTaskTimeRealtime', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows an entry another tab logged and the new total, without a reload', async () => {
    const { section, setTimeEntries } = await openTime()

    setTimeEntries([OWN_TIME_ENTRY, NEW_ENTRY])
    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        entryEvent(NEW_ENTRY, OTHER_TAB_ID),
      )
    })

    expect(await section.findByText('Pairing from another tab')).toBeVisible()
    await waitFor(() =>
      expect(section.getByRole('progressbar')).toHaveAttribute(
        'aria-valuenow',
        '90',
      ),
    )
    expect(section.getByText('Перевитрата: +45хв')).toBeVisible()
  })

  test('shows an entry another tab changed', async () => {
    const { section, setTimeEntries } = await openTime()

    const changed = { ...OWN_TIME_ENTRY, note: 'Edited elsewhere' }

    setTimeEntries([changed])
    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TIME_ENTRY_UPDATED,
        entryEvent(changed, OTHER_TAB_ID),
      )
    })

    expect(await section.findByText('Edited elsewhere')).toBeVisible()
    expect(section.queryByText('Review of the layout')).not.toBeInTheDocument()
  })

  test('drops an entry another tab deleted', async () => {
    const { section, setTimeEntries } = await openTime()

    setTimeEntries([])
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TIME_ENTRY_DELETED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        taskId: FOOTER_TASK.id,
        entryId: OWN_TIME_ENTRY.id,
      })
    })

    expect(await section.findByText('Записів часу ще немає')).toBeVisible()
  })

  test('refreshes the time with the subtasks when another tab logs time on a subtask', async () => {
    const { section, setTimeEntries } = await openTime()

    const subtaskEntry = { ...NEW_ENTRY, taskId: SUBTASK.id }

    setTimeEntries([OWN_TIME_ENTRY, subtaskEntry])
    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        entryEvent(subtaskEntry, OTHER_TAB_ID),
      )
    })

    await waitFor(() =>
      expect(valueOfTerm(section, 'З підзадачами')).toBe('2г 15хв'),
    )
    expect(section.queryByText('Pairing from another tab')).not.toBeInTheDocument()
  })

  test('does not ask again for an entry of another task', async () => {
    const { fetchMock } = await openTime()

    const before = countRequests(fetchMock, ENTRIES_PATH)

    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        entryEvent({ ...NEW_ENTRY, taskId: CONTACT_TASK.id }, OTHER_TAB_ID),
      )
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, ENTRIES_PATH)).toBe(before)
  })

  test('does not ask again for the echo of its own entry', async () => {
    const { fetchMock } = await openTime()

    const before = countRequests(fetchMock, ENTRIES_PATH)

    act(() => {
      fakeSocket.serverEmits(
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        entryEvent(NEW_ENTRY, TAB_ID),
      )
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, ENTRIES_PATH)).toBe(before)
  })
})
