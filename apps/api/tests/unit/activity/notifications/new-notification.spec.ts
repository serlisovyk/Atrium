import { describe, expect, expectTypeOf, test } from 'vitest'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import type { NewNotification } from '@modules/activity/notifications'

const BASE = {
  userId: 'user',
  type: NOTIFICATION_TYPE.TASK_ASSIGNED,
} as const

describe('NewNotification', () => {
  test('accepts a notification of a workspace, of a project and of a task', () => {
    const notifications: NewNotification[] = [
      { ...BASE },
      { ...BASE, workspaceId: 'workspace' },
      { ...BASE, workspaceId: 'workspace', projectId: 'project' },
      {
        ...BASE,
        workspaceId: 'workspace',
        projectId: 'project',
        taskId: 'task',
      },
    ]

    expect(notifications).toHaveLength(4)
  })

  test('does not compile a task without its project and workspace, or a project without its workspace', () => {
    const projectWithoutWorkspace = { ...BASE, projectId: 'project' }

    const taskWithoutAnything = { ...BASE, taskId: 'task' }

    const taskWithoutProject = { ...BASE, workspaceId: 'workspace', taskId: 'task' }

    expectTypeOf(projectWithoutWorkspace).not.toExtend<NewNotification>()
    expectTypeOf(taskWithoutAnything).not.toExtend<NewNotification>()
    expectTypeOf(taskWithoutProject).not.toExtend<NewNotification>()
  })
})
