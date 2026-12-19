import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TimeEntry } from '@atrium/shared'
import type { RealtimeService } from '@modules/platform/realtime'
import { TaskTimeEntryListener } from '@modules/platform/realtime/listeners/task-time-entry.listener'

const PROJECT_ID = 'project-1'

const TASK_ID = 'task-1'

const ENTRY = { id: 'entry-1' } as TimeEntry

function createListener() {
  const publishToProject = vi.fn()

  const listener = new TaskTimeEntryListener({
    publishToProject,
  } as unknown as RealtimeService)

  return { listener, publishToProject }
}

describe('TaskTimeEntryListener', () => {
  test.each([
    ['onCreated' as const, SOCKET_EVENT.TIME_ENTRY_CREATED],
    ['onUpdated' as const, SOCKET_EVENT.TIME_ENTRY_UPDATED],
  ])('%s sends the entry to the project room', (handler, socketEvent) => {
    const { listener, publishToProject } = createListener()

    listener[handler]({ projectId: PROJECT_ID, taskId: TASK_ID, entry: ENTRY })

    expect(publishToProject).toHaveBeenCalledWith(PROJECT_ID, socketEvent, {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      entry: ENTRY,
    })
  })

  test('sends the id of a removed entry', () => {
    const { listener, publishToProject } = createListener()

    listener.onDeleted({ projectId: PROJECT_ID, taskId: TASK_ID, entryId: 'e' })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.TIME_ENTRY_DELETED,
      { projectId: PROJECT_ID, taskId: TASK_ID, entryId: 'e' },
    )
  })
})
