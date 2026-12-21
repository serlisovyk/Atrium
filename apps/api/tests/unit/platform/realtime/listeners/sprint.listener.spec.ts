import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type Sprint } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { SprintListener } from '@modules/platform/realtime/listeners/sprint.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const SPRINT: Sprint = {
  id: 'sprint-1',
  number: 1,
  name: 'Sprint 1',
  goal: '',
  startDate: null,
  endDate: null,
  state: 'planned',
  startPoints: null,
  completedPoints: null,
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
}

function createListener() {
  const publishToProject = vi.fn()

  const publishResync = vi.fn()

  const listener = new SprintListener(
    createStub(RealtimeService, {
      publishToProject,
      publishResync,
    }),
  )

  return { listener, publishToProject, publishResync }
}

describe('SprintListener', () => {
  test('sends a created sprint to the project room', () => {
    const { listener, publishToProject } = createListener()

    listener.onCreated({ projectId: PROJECT_ID, sprint: SPRINT })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.SPRINT_CREATED,
      { projectId: PROJECT_ID, sprint: SPRINT },
    )
  })

  test('sends an updated sprint and a resync when tasks moved', () => {
    const { listener, publishToProject, publishResync } = createListener()

    listener.onUpdated({ projectId: PROJECT_ID, sprint: SPRINT, movedCount: 3 })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.SPRINT_UPDATED,
      { projectId: PROJECT_ID, sprint: SPRINT },
    )
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })

  test('sends an updated sprint and no resync when no task moved', () => {
    const { listener, publishResync } = createListener()

    listener.onUpdated({ projectId: PROJECT_ID, sprint: SPRINT, movedCount: 0 })

    expect(publishResync).not.toHaveBeenCalled()
  })

  test('sends a deleted sprint and a resync when its tasks left', () => {
    const { listener, publishToProject, publishResync } = createListener()

    listener.onDeleted({
      projectId: PROJECT_ID,
      sprintId: 'sprint-1',
      movedCount: 1,
    })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.SPRINT_DELETED,
      { projectId: PROJECT_ID, sprintId: 'sprint-1' },
    )
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })
})
