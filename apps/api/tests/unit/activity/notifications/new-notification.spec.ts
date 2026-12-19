import { describe, expect, test } from 'vitest'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import type { NewNotification } from '@modules/activity/notifications'

const BASE = {
  userId: 'user',
  type: NOTIFICATION_TYPE.TASK_ASSIGNED,
}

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
    const wrong: NewNotification[] = [
      // @ts-expect-error a project needs its workspace
      { ...BASE, projectId: 'project' },
      // @ts-expect-error a task needs its project and its workspace
      { ...BASE, taskId: 'task' },
      // @ts-expect-error a task needs its project
      { ...BASE, workspaceId: 'workspace', taskId: 'task' },
    ]

    expect(wrong).toHaveLength(3)
  })
})
