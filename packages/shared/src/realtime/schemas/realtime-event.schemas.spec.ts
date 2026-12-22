import { describe, expect, test } from 'vitest'
import {
  accessRevokedEventSchema,
  labelDeletedEventSchema,
  labelEventSchema,
  notificationCreatedEventSchema,
  projectDeletedEventSchema,
  projectEventSchema,
  projectPresenceEventSchema,
  projectResyncEventSchema,
  sessionEndedEventSchema,
  sprintDeletedEventSchema,
  sprintEventSchema,
  statusDeletedEventSchema,
  statusEventSchema,
  statusMovedEventSchema,
  tabIdSchema,
  taskTemplateDeletedEventSchema,
  taskTemplateEventSchema,
  taskDeletedEventSchema,
  taskChangedEventSchema,
  taskCommentDeletedEventSchema,
  taskCommentEventSchema,
  taskMovedEventSchema,
  timeEntryDeletedEventSchema,
  timeEntryEventSchema,
  timerStartedEventSchema,
  timerStoppedEventSchema,
  trashChangedEventSchema,
  workspaceEventSchema,
} from './realtime-event.schemas'
import { SOCKET_EVENT } from '../constants'

const ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'
const OTHER_ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'
const DATE = '2026-12-09T10:00:00.000Z'

const project = {
  id: ID,
  name: 'Site',
  key: 'WEB',
  description: '',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: DATE,
  updatedAt: DATE,
}

const status = { id: ID, name: 'Todo', color: 'gray', category: 'unstarted' }

const task = {
  id: ID,
  number: 3,
  key: 'WEB-3',
  title: 'Task',
  description: '',
  statusId: OTHER_ID,
  assigneeId: null,
  creatorId: ID,
  dueDate: null,
  estimateMinutes: null,
  spentMinutes: 0,
  spentWithSubtasksMinutes: 0,
  priority: 'none',
  points: null,
  sprintId: null,
  parentId: null,
  parentKey: null,
  subtaskProgress: { done: 0, total: 0 },
  isBlocked: false,
  attachmentCount: 0,
  labelIds: [],
  closedAt: null,
  createdAt: DATE,
  updatedAt: DATE,
}

describe('tabIdSchema', () => {
  test.each([[ID], [crypto.randomUUID()]])('accepts the UUID %s', (value) => {
    expect(tabIdSchema.safeParse(value).success).toBe(true)
  })

  test.each([[undefined], [''], ['tab-1'], [42], [[ID]]])('rejects %j', (value) => {
    expect(tabIdSchema.safeParse(value).success).toBe(false)
  })
})

describe('the project events', () => {
  test('carry the project and the origin tab', () => {
    expect(projectEventSchema.parse({ originId: ID, project }).project.key).toBe(
      'WEB',
    )
    expect(projectEventSchema.safeParse({ originId: null, project }).success).toBe(
      true,
    )
  })

  test('reject a missing origin and a malformed one', () => {
    expect(projectEventSchema.safeParse({ project }).success).toBe(false)
    expect(projectEventSchema.safeParse({ originId: 'tab', project }).success).toBe(
      false,
    )
  })

  test('a deleted project carries its id', () => {
    expect(
      projectDeletedEventSchema.safeParse({ originId: null, projectId: ID }).success,
    ).toBe(true)
    expect(projectDeletedEventSchema.safeParse({ originId: null }).success).toBe(
      false,
    )
  })

  test('a resync carries the project id', () => {
    expect(
      projectResyncEventSchema.safeParse({ originId: ID, projectId: ID }).success,
    ).toBe(true)
  })
})

describe('the workspace event', () => {
  const workspace = {
    id: ID,
    name: 'Site',
    slug: 'site',
    iconUrl: null,
    createdAt: DATE,
  }

  test('carries the workspace without the role of whoever changed it', () => {
    const event = { originId: ID, workspace: { ...workspace, role: 'owner' } }

    expect(workspaceEventSchema.parse(event).workspace).toEqual(workspace)
  })

  test('rejects a missing workspace and a missing origin', () => {
    expect(workspaceEventSchema.safeParse({ originId: null }).success).toBe(false)
    expect(workspaceEventSchema.safeParse({ workspace }).success).toBe(false)
  })

  test('is sent under the name workspace:updated', () => {
    expect(SOCKET_EVENT.WORKSPACE_UPDATED).toBe('workspace:updated')
  })
})

describe('the status events', () => {
  test('carry the project and the status', () => {
    expect(
      statusEventSchema.safeParse({ originId: null, projectId: ID, status }).success,
    ).toBe(true)
  })

  test('a move carries the neighbour above, or null for the first place', () => {
    const base = { originId: null, projectId: ID, status }

    expect(
      statusMovedEventSchema.safeParse({ ...base, afterId: null }).success,
    ).toBe(true)
    expect(
      statusMovedEventSchema.safeParse({ ...base, afterId: OTHER_ID }).success,
    ).toBe(true)
    expect(statusMovedEventSchema.safeParse(base).success).toBe(false)
  })

  test('a delete carries where its tasks went, or null', () => {
    const base = { originId: null, projectId: ID, statusId: ID }

    expect(
      statusDeletedEventSchema.safeParse({ ...base, moveTo: null }).success,
    ).toBe(true)
    expect(
      statusDeletedEventSchema.safeParse({ ...base, moveTo: OTHER_ID }).success,
    ).toBe(true)
    expect(statusDeletedEventSchema.safeParse(base).success).toBe(false)
  })
})

describe('the task events', () => {
  test('carry the project and the task', () => {
    expect(
      taskChangedEventSchema.safeParse({ originId: ID, projectId: ID, task })
        .success,
    ).toBe(true)
    expect(
      taskChangedEventSchema.safeParse({ originId: ID, projectId: ID }).success,
    ).toBe(false)
  })

  test('a move carries both neighbours', () => {
    const base = { originId: null, projectId: ID, task }

    expect(
      taskMovedEventSchema.safeParse({ ...base, beforeId: null, afterId: OTHER_ID })
        .success,
    ).toBe(true)
    expect(taskMovedEventSchema.safeParse({ ...base, beforeId: null }).success).toBe(
      false,
    )
  })

  test('a delete carries the task and its subtasks', () => {
    const base = { originId: null, projectId: ID, taskId: ID }

    expect(
      taskDeletedEventSchema.safeParse({ ...base, subtaskIds: [OTHER_ID] }).success,
    ).toBe(true)
    expect(taskDeletedEventSchema.safeParse(base).success).toBe(false)
    expect(
      taskDeletedEventSchema.safeParse({ ...base, subtaskIds: ['x'] }).success,
    ).toBe(false)
  })
})

describe('accessRevokedEventSchema', () => {
  test('names the workspace and the project, or null for the whole workspace', () => {
    expect(
      accessRevokedEventSchema.safeParse({ workspaceId: ID, projectId: null })
        .success,
    ).toBe(true)
    expect(
      accessRevokedEventSchema.safeParse({ workspaceId: ID, projectId: OTHER_ID })
        .success,
    ).toBe(true)
    expect(accessRevokedEventSchema.safeParse({ workspaceId: ID }).success).toBe(
      false,
    )
  })
})

describe('sessionEndedEventSchema', () => {
  test.each([['token-expired'], ['session-revoked']])(
    'accepts the reason %s',
    (reason) => {
      expect(sessionEndedEventSchema.safeParse({ reason }).success).toBe(true)
    },
  )

  test.each([[{}], [{ reason: 'banned' }], [{ reason: 1 }]])(
    'rejects %j',
    (payload) => {
      expect(sessionEndedEventSchema.safeParse(payload).success).toBe(false)
    },
  )
})

describe('the comment events', () => {
  const comment = {
    id: ID,
    taskId: OTHER_ID,
    authorId: ID,
    body: 'Hi',
    createdAt: DATE,
    editedAt: null,
  }

  test('carry the comment with its project and task', () => {
    const event = { originId: null, projectId: ID, taskId: OTHER_ID, comment }

    expect(taskCommentEventSchema.safeParse(event).success).toBe(true)
    expect(
      taskCommentEventSchema.safeParse({ ...event, comment: undefined }).success,
    ).toBe(false)
  })

  test('a deleted comment carries the ids only', () => {
    const event = { originId: ID, projectId: ID, taskId: OTHER_ID, commentId: ID }

    expect(taskCommentDeletedEventSchema.safeParse(event).success).toBe(true)
    expect(
      taskCommentDeletedEventSchema.safeParse({ ...event, commentId: 'x' }).success,
    ).toBe(false)
  })
})

describe('the label events', () => {
  const label = { id: ID, name: 'bug', color: 'red' }

  test('carry the project and the label', () => {
    expect(
      labelEventSchema.safeParse({ originId: null, projectId: ID, label }).success,
    ).toBe(true)
    expect(
      labelEventSchema.safeParse({ originId: null, projectId: ID }).success,
    ).toBe(false)
  })

  test('a deleted label carries its id only', () => {
    const event = { originId: ID, projectId: ID, labelId: OTHER_ID }

    expect(labelDeletedEventSchema.safeParse(event).success).toBe(true)
    expect(
      labelDeletedEventSchema.safeParse({ ...event, labelId: 'x' }).success,
    ).toBe(false)
  })
})

describe('the task template events', () => {
  const template = {
    id: ID,
    name: 'Bug',
    titlePrefix: '',
    description: '',
    labelIds: [],
    priority: 'none',
    estimateMinutes: null,
    points: null,
  }

  test('carry the project and the template', () => {
    expect(
      taskTemplateEventSchema.safeParse({ originId: null, projectId: ID, template })
        .success,
    ).toBe(true)
    expect(
      taskTemplateEventSchema.safeParse({ originId: null, projectId: ID }).success,
    ).toBe(false)
  })

  test('a deleted template carries its id only', () => {
    const event = { originId: ID, projectId: ID, templateId: OTHER_ID }

    expect(taskTemplateDeletedEventSchema.safeParse(event).success).toBe(true)
    expect(
      taskTemplateDeletedEventSchema.safeParse({ ...event, templateId: 'x' })
        .success,
    ).toBe(false)
  })
})

describe('the sprint events', () => {
  const sprint = {
    id: ID,
    number: 1,
    name: 'Sprint 1',
    goal: '',
    startDate: null,
    endDate: null,
    state: 'planned',
    startPoints: null,
    completedPoints: null,
    createdAt: DATE,
    updatedAt: DATE,
  }

  test('carry the project and the sprint', () => {
    expect(
      sprintEventSchema.safeParse({ originId: null, projectId: ID, sprint }).success,
    ).toBe(true)
    expect(
      sprintEventSchema.safeParse({ originId: null, projectId: ID }).success,
    ).toBe(false)
  })

  test('a deleted sprint carries its id only', () => {
    const event = { originId: ID, projectId: ID, sprintId: OTHER_ID }

    expect(sprintDeletedEventSchema.safeParse(event).success).toBe(true)
    expect(
      sprintDeletedEventSchema.safeParse({ ...event, sprintId: 'x' }).success,
    ).toBe(false)
  })
})

describe('the presence event', () => {
  const user = { id: ID, name: 'Anna', avatarUrl: null }

  test('carries the project and the people in it', () => {
    expect(
      projectPresenceEventSchema.safeParse({ projectId: ID, users: [user] }).success,
    ).toBe(true)
    expect(
      projectPresenceEventSchema.safeParse({ projectId: ID, users: [] }).success,
    ).toBe(true)
  })

  test('rejects a person without an id or a name and a project that is not an id', () => {
    expect(
      projectPresenceEventSchema.safeParse({ projectId: ID, users: [{ id: ID }] })
        .success,
    ).toBe(false)
    expect(
      projectPresenceEventSchema.safeParse({ projectId: 'x', users: [user] })
        .success,
    ).toBe(false)
  })
})

describe('the time entry events', () => {
  const entry = {
    id: ID,
    taskId: OTHER_ID,
    author: { id: ID, name: 'Anna', avatarUrl: null },
    date: '2026-12-11',
    minutes: 90,
    note: '',
    createdAt: DATE,
    updatedAt: DATE,
  }

  test('carry the project, the task and the entry', () => {
    const event = { originId: null, projectId: ID, taskId: OTHER_ID, entry }

    expect(timeEntryEventSchema.safeParse(event).success).toBe(true)
    expect(
      timeEntryEventSchema.safeParse({ ...event, entry: undefined }).success,
    ).toBe(false)
  })

  test('a deleted entry carries the ids only', () => {
    const event = { originId: ID, projectId: ID, taskId: OTHER_ID, entryId: ID }

    expect(timeEntryDeletedEventSchema.safeParse(event).success).toBe(true)
    expect(
      timeEntryDeletedEventSchema.safeParse({ ...event, entryId: 'x' }).success,
    ).toBe(false)
  })
})

describe('the timer events', () => {
  const timer = {
    id: ID,
    startedAt: DATE,
    date: '2026-12-11',
    task: {
      id: OTHER_ID,
      number: 3,
      title: 'Task',
      projectId: ID,
      projectKey: 'WEB',
      workspaceSlug: 'site',
    },
  }

  const entry = {
    id: ID,
    taskId: OTHER_ID,
    author: { id: ID, name: 'Anna', avatarUrl: null },
    date: '2026-12-11',
    minutes: 1800,
    note: '',
    createdAt: DATE,
    updatedAt: DATE,
  }

  test('a start carries the timer, with no origin', () => {
    expect(timerStartedEventSchema.safeParse({ timer }).success).toBe(true)
    expect(timerStartedEventSchema.safeParse({}).success).toBe(false)
  })

  test('a stop carries the task and the entry or null', () => {
    expect(
      timerStoppedEventSchema.safeParse({ taskId: OTHER_ID, entry }).success,
    ).toBe(true)
    expect(
      timerStoppedEventSchema.safeParse({ taskId: OTHER_ID, entry: null }).success,
    ).toBe(true)
    expect(timerStoppedEventSchema.safeParse({ taskId: OTHER_ID }).success).toBe(
      false,
    )
  })
})

describe('the trash events', () => {
  test('a changed trash carries the project and the origin tab', () => {
    expect(
      trashChangedEventSchema.safeParse({ originId: ID, projectId: ID }).success,
    ).toBe(true)
    expect(
      trashChangedEventSchema.safeParse({ originId: null, projectId: ID }).success,
    ).toBe(true)
  })

  test('rejects a missing project and a malformed origin', () => {
    expect(trashChangedEventSchema.safeParse({ originId: null }).success).toBe(false)
    expect(
      trashChangedEventSchema.safeParse({ originId: 'tab', projectId: ID }).success,
    ).toBe(false)
  })

  test('a restored task is a changed task', () => {
    expect(
      taskChangedEventSchema.safeParse({ originId: null, projectId: ID, task })
        .success,
    ).toBe(true)
  })
})

describe('notificationCreatedEventSchema', () => {
  test('carries the id and the type of the notification, and no origin', () => {
    expect(
      notificationCreatedEventSchema.parse({ id: ID, type: 'task_commented' }),
    ).toEqual({ id: ID, type: 'task_commented' })
  })

  test.each([
    [{ type: 'task_commented' }],
    [{ id: 'x', type: 'task_commented' }],
    [{ id: ID, type: 'mention' }],
  ])('rejects %j', (event) => {
    expect(notificationCreatedEventSchema.safeParse(event).success).toBe(false)
  })

  test('is sent under the name notification:created', () => {
    expect(SOCKET_EVENT.NOTIFICATION_CREATED).toBe('notification:created')
  })
})
