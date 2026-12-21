import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type Label } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { LabelListener } from '@modules/platform/realtime/listeners/label.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const LABEL: Label = {
  id: '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b',
  name: 'Bug',
  color: 'red',
}

function createListener() {
  const publishToProject = vi.fn()

  const publishResync = vi.fn()

  const listener = new LabelListener(
    createStub(RealtimeService, {
      publishToProject,
      publishResync,
    }),
  )

  return { listener, publishToProject, publishResync }
}

describe('LabelListener', () => {
  test.each([
    ['onCreated' as const, SOCKET_EVENT.LABEL_CREATED],
    ['onUpdated' as const, SOCKET_EVENT.LABEL_UPDATED],
  ])('%s sends the label to the project room', (handler, socketEvent) => {
    const { listener, publishToProject } = createListener()

    listener[handler]({ projectId: PROJECT_ID, label: LABEL })

    expect(publishToProject).toHaveBeenCalledWith(PROJECT_ID, socketEvent, {
      projectId: PROJECT_ID,
      label: LABEL,
    })
  })

  test('sends a deleted label and a resync when tasks held it', () => {
    const { listener, publishToProject, publishResync } = createListener()

    listener.onDeleted({ projectId: PROJECT_ID, labelId: 'label-1', taskCount: 2 })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.LABEL_DELETED,
      { projectId: PROJECT_ID, labelId: 'label-1' },
    )
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })

  test('sends a deleted label and no resync when no task held it', () => {
    const { listener, publishResync } = createListener()

    listener.onDeleted({ projectId: PROJECT_ID, labelId: 'label-1', taskCount: 0 })

    expect(publishResync).not.toHaveBeenCalled()
  })
})
