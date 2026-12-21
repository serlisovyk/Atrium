import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type Status } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { StatusListener } from '@modules/platform/realtime/listeners/status.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const STATUS: Status = {
  id: 'status-1',
  name: 'Todo',
  color: 'gray',
  category: 'unstarted',
}

function createListener() {
  const publishToProject = vi.fn()

  const publishResync = vi.fn()

  const listener = new StatusListener(
    createStub(RealtimeService, {
      publishToProject,
      publishResync,
    }),
  )

  return { listener, publishToProject, publishResync }
}

describe('StatusListener', () => {
  test('sends a created status', () => {
    const { listener, publishToProject } = createListener()

    listener.onCreated({ projectId: PROJECT_ID, status: STATUS })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.STATUS_CREATED,
      { projectId: PROJECT_ID, status: STATUS },
    )
  })

  test('sends an updated status and a resync when its category changed', () => {
    const { listener, publishToProject, publishResync } = createListener()

    listener.onUpdated({
      projectId: PROJECT_ID,
      status: STATUS,
      isCategoryChanged: true,
    })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.STATUS_UPDATED,
      { projectId: PROJECT_ID, status: STATUS },
    )
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })

  test('sends an updated status and no resync when only its name changed', () => {
    const { listener, publishResync } = createListener()

    listener.onUpdated({
      projectId: PROJECT_ID,
      status: STATUS,
      isCategoryChanged: false,
    })

    expect(publishResync).not.toHaveBeenCalled()
  })

  test('sends a moved status with the status it follows', () => {
    const { listener, publishToProject } = createListener()

    listener.onMoved({ projectId: PROJECT_ID, status: STATUS, afterId: 'other' })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.STATUS_MOVED,
      {
        projectId: PROJECT_ID,
        status: STATUS,
        afterId: 'other',
      },
    )
  })

  test('sends a deleted status and a resync when tasks moved', () => {
    const { listener, publishToProject, publishResync } = createListener()

    listener.onDeleted({
      projectId: PROJECT_ID,
      statusId: 's',
      moveTo: 't',
      movedCount: 3,
    })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.STATUS_DELETED,
      { projectId: PROJECT_ID, statusId: 's', moveTo: 't' },
    )
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })

  test('sends a deleted status and no resync when no task moved', () => {
    const { listener, publishResync } = createListener()

    listener.onDeleted({
      projectId: PROJECT_ID,
      statusId: 's',
      moveTo: null,
      movedCount: 0,
    })

    expect(publishResync).not.toHaveBeenCalled()
  })
})
