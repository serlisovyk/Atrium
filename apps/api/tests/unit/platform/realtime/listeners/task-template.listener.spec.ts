import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TaskTemplate } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TaskTemplateListener } from '@modules/platform/realtime/listeners/task-template.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const TEMPLATE: TaskTemplate = {
  id: 'template-1',
  name: 'Bug report',
  titlePrefix: '',
  description: '',
  labelIds: [],
  priority: 'medium',
  estimateMinutes: null,
  points: null,
}

function createListener() {
  const publishToProject = vi.fn()

  const listener = new TaskTemplateListener(
    createStub(RealtimeService, {
      publishToProject,
    }),
  )

  return { listener, publishToProject }
}

describe('TaskTemplateListener', () => {
  test.each([
    ['onCreated' as const, SOCKET_EVENT.TASK_TEMPLATE_CREATED],
    ['onUpdated' as const, SOCKET_EVENT.TASK_TEMPLATE_UPDATED],
  ])('%s sends the template to the project room', (handler, socketEvent) => {
    const { listener, publishToProject } = createListener()

    listener[handler]({ projectId: PROJECT_ID, template: TEMPLATE })

    expect(publishToProject).toHaveBeenCalledWith(PROJECT_ID, socketEvent, {
      projectId: PROJECT_ID,
      template: TEMPLATE,
    })
  })

  test('sends the id of a deleted template', () => {
    const { listener, publishToProject } = createListener()

    listener.onDeleted({ projectId: PROJECT_ID, templateId: 'template-1' })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      { projectId: PROJECT_ID, templateId: 'template-1' },
    )
  })
})
