import { randomUUID } from 'node:crypto'
import { vi } from 'vitest'
import { DEFAULT_LANGUAGE, DEFAULT_TEXT_SIZE, DEFAULT_THEME } from '@atrium/shared'
import { createModel } from './model'
import type {
  Row,
  StoredAuditEvent,
  StoredInvite,
  StoredLabel,
  StoredMembership,
  StoredNotification,
  StoredProject,
  StoredProjectGuest,
  StoredRefreshToken,
  StoredResetLink,
  StoredSavedItem,
  StoredSprint,
  StoredStatus,
  StoredTask,
  StoredTaskComment,
  StoredTaskEvent,
  StoredTaskLabel,
  StoredTaskLink,
  StoredTaskTemplate,
  StoredTaskTemplateLabel,
  StoredTaskTimer,
  StoredTaskWatcher,
  StoredTimeEntry,
  StoredUser,
  StoredWorkspace,
} from './types'

export type {
  StoredAuditEvent,
  StoredInvite,
  StoredLabel,
  StoredMembership,
  StoredProject,
  StoredProjectGuest,
  StoredRefreshToken,
  StoredResetLink,
  StoredSprint,
  StoredStatus,
  StoredTask,
  StoredTaskComment,
  StoredTaskEvent,
  StoredTaskLabel,
  StoredTaskLink,
  StoredTaskTemplate,
  StoredTaskTemplateLabel,
  StoredTaskTimer,
  StoredTaskWatcher,
  StoredTimeEntry,
  StoredUser,
  StoredWorkspace,
} from './types'

const MAX_USES_REFERENCE = { fieldReference: 'maxUses' }

export const db = {
  users: [] as StoredUser[],
  refreshTokens: [] as StoredRefreshToken[],
  workspaces: [] as StoredWorkspace[],
  memberships: [] as StoredMembership[],
  invites: [] as StoredInvite[],
  projects: [] as StoredProject[],
  projectGuests: [] as StoredProjectGuest[],
  statuses: [] as StoredStatus[],
  labels: [] as StoredLabel[],
  sprints: [] as StoredSprint[],
  tasks: [] as StoredTask[],
  taskEvents: [] as StoredTaskEvent[],
  taskComments: [] as StoredTaskComment[],
  timeEntries: [] as StoredTimeEntry[],
  taskTimers: [] as StoredTaskTimer[],
  taskLabels: [] as StoredTaskLabel[],
  taskLinks: [] as StoredTaskLink[],
  taskTemplates: [] as StoredTaskTemplate[],
  taskTemplateLabels: [] as StoredTaskTemplateLabel[],
  passwordResetLinks: [] as StoredResetLink[],
  auditEvents: [] as StoredAuditEvent[],
  notifications: [] as StoredNotification[],
  savedItems: [] as StoredSavedItem[],
  taskWatchers: [] as StoredTaskWatcher[],
}

function removeWhere<T>(rows: T[], isRemoved: (row: T) => boolean) {
  rows.splice(0, rows.length, ...rows.filter((row) => !isRemoved(row)))
}

function withMembership(guest: Row): Row {
  const membership = db.memberships.find(({ id }) => id === guest.membershipId)

  return {
    ...guest,
    membership: membership && {
      ...membership,
      user: db.users.find(({ id }) => id === membership.userId),
    },
  }
}

function enrichProject(row: Row): Row {
  return {
    ...row,
    workspace: {
      memberships: db.memberships.filter(
        ({ workspaceId }) => workspaceId === row.workspaceId,
      ),
    },
    tasks: db.tasks.filter(({ projectId }) => projectId === row.id),
    guests: db.projectGuests
      .filter(({ projectId }) => projectId === row.id)
      .map((guest) => withMembership({ ...guest })),
  }
}

function findProject(projectId: unknown): Row | undefined {
  const project = db.projects.find(({ id }) => id === projectId)

  if (!project) return undefined

  return enrichProject({ ...project })
}

function enrichLinkedTask(taskId: unknown): Row | undefined {
  const task = db.tasks.find(({ id }) => id === taskId)

  if (!task) return undefined

  return {
    ...task,
    status: db.statuses.find(({ id }) => id === task.statusId),
    project: findProject(task.projectId),
  }
}

function removeTasks(isRemoved: (task: StoredTask) => boolean) {
  const removedIds = db.tasks.filter(isRemoved).map(({ id }) => id)

  removeWhere(db.taskEvents, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(db.taskComments, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(db.timeEntries, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(db.taskTimers, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(db.taskLabels, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(db.taskWatchers, ({ taskId }) => removedIds.includes(taskId))
  removeWhere(
    db.taskLinks,
    ({ fromTaskId, toTaskId }) =>
      removedIds.includes(fromTaskId) || removedIds.includes(toTaskId),
  )
  removeWhere(db.tasks, isRemoved)
}

function removeTemplates(isRemoved: (template: StoredTaskTemplate) => boolean) {
  const removedIds = db.taskTemplates.filter(isRemoved).map(({ id }) => id)

  removeWhere(db.taskTemplateLabels, ({ templateId }) =>
    removedIds.includes(templateId),
  )
  removeWhere(db.taskTemplates, isRemoved)
}

function removeProjects(isRemoved: (project: StoredProject) => boolean) {
  const removedIds = db.projects.filter(isRemoved).map(({ id }) => id)

  removeTasks(({ projectId }) => removedIds.includes(projectId))
  removeWhere(db.statuses, ({ projectId }) => removedIds.includes(projectId))
  removeWhere(db.labels, ({ projectId }) => removedIds.includes(projectId))
  removeWhere(db.sprints, ({ projectId }) => removedIds.includes(projectId))
  removeTemplates(({ projectId }) => removedIds.includes(projectId))
  removeWhere(db.projects, isRemoved)
}

const models = {
  user: createModel({
    rows: db.users,
    unique: [['email']],
    defaults: () => ({
      id: randomUUID(),
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
      textSize: DEFAULT_TEXT_SIZE,
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
      bannedAt: null,
      banReason: null,
      lastWorkspaceId: null,
      createdAt: new Date(),
    }),
  }),
  refreshToken: createModel({
    rows: db.refreshTokens,
    unique: [['tokenHash']],
    defaults: () => ({ id: randomUUID(), rotatedAt: null, createdAt: new Date() }),
  }),
  workspace: createModel({
    rows: db.workspaces,
    unique: [['slug']],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
    onDelete: (row) => {
      removeWhere(db.memberships, ({ workspaceId }) => workspaceId === row.id)
      removeWhere(db.invites, ({ workspaceId }) => workspaceId === row.id)
      removeProjects(({ workspaceId }) => workspaceId === row.id)
      removeWhere(db.projectGuests, ({ membershipId }) =>
        db.memberships.every(({ id }) => id !== membershipId),
      )
    },
  }),
  membership: createModel({
    rows: db.memberships,
    unique: [['userId', 'workspaceId']],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
    enrich: (row) => ({
      ...row,
      user: db.users.find(({ id }) => id === row.userId),
      workspace: db.workspaces.find(({ id }) => id === row.workspaceId),
      projects: db.projectGuests.filter(
        ({ membershipId }) => membershipId === row.id,
      ),
    }),
    onDelete: (row) => {
      removeWhere(db.projectGuests, ({ membershipId }) => membershipId === row.id)
    },
  }),
  invite: {
    ...createModel({
      rows: db.invites,
      unique: [['tokenHash']],
      defaults: () => ({
        id: randomUUID(),
        usedCount: 0,
        revokedAt: null,
        createdAt: new Date(),
      }),
      enrich: (row) => ({
        ...row,
        workspace: db.workspaces.find(({ id }) => id === row.workspaceId),
        createdBy: db.users.find(({ id }) => id === row.createdById),
      }),
    }),
    fields: { maxUses: MAX_USES_REFERENCE },
  },
  project: createModel({
    rows: db.projects,
    unique: [['workspaceId', 'key']],
    defaults: () => ({
      id: randomUUID(),
      description: '',
      taskCounter: 0,
      archivedAt: null,
      sprintsEnabled: false,
      sprintCounter: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    enrich: enrichProject,
    onDelete: (row) => {
      removeWhere(db.projectGuests, ({ projectId }) => projectId === row.id)
      removeTasks(({ projectId }) => projectId === row.id)
      removeWhere(db.statuses, ({ projectId }) => projectId === row.id)
      removeWhere(db.labels, ({ projectId }) => projectId === row.id)
      removeWhere(db.sprints, ({ projectId }) => projectId === row.id)
      removeTemplates(({ projectId }) => projectId === row.id)
    },
  }),
  projectGuest: createModel({
    rows: db.projectGuests,
    unique: [['projectId', 'membershipId']],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
    enrich: withMembership,
  }),
  status: createModel({
    rows: db.statuses,
    unique: [],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
  }),
  label: createModel({
    rows: db.labels,
    unique: [['projectId', 'nameKey']],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
    onDelete: (row) => {
      removeWhere(db.taskLabels, ({ labelId }) => labelId === row.id)
      removeWhere(db.taskTemplateLabels, ({ labelId }) => labelId === row.id)
    },
  }),
  sprint: createModel({
    rows: db.sprints,
    unique: [['projectId', 'number']],
    defaults: () => ({
      id: randomUUID(),
      goal: '',
      startDate: null,
      endDate: null,
      state: 'planned',
      startPoints: null,
      completedPoints: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    onDelete: (row) => {
      for (const task of db.tasks) {
        if (task.sprintId === row.id) task.sprintId = null
      }
    },
  }),
  taskTemplate: createModel({
    rows: db.taskTemplates,
    unique: [['projectId', 'nameKey']],
    defaults: () => ({
      id: randomUUID(),
      titlePrefix: '',
      description: '',
      priority: 'none',
      estimateMinutes: null,
      points: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    enrich: (row) => ({
      ...row,
      labels: db.taskTemplateLabels.filter(
        ({ templateId }) => templateId === row.id,
      ),
    }),
    onDelete: (row) => {
      removeWhere(db.taskTemplateLabels, ({ templateId }) => templateId === row.id)
    },
  }),
  taskTemplateLabel: createModel({
    rows: db.taskTemplateLabels,
    unique: [['templateId', 'labelId']],
    defaults: () => ({}),
  }),
  taskLink: createModel({
    rows: db.taskLinks,
    unique: [['fromTaskId', 'toTaskId', 'type']],
    defaults: () => ({ id: randomUUID(), createdAt: new Date() }),
    enrich: (row) => ({
      ...row,
      from: enrichLinkedTask(row.fromTaskId),
      to: enrichLinkedTask(row.toTaskId),
    }),
  }),
  taskLabel: createModel({
    rows: db.taskLabels,
    unique: [['taskId', 'labelId']],
    defaults: () => ({}),
  }),
  task: createModel({
    rows: db.tasks,
    unique: [['projectId', 'number']],
    defaults: () => ({
      id: randomUUID(),
      description: '',
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      sprintId: null,
      parentId: null,
      closedAt: null,
      deletedAt: null,
      deletedById: null,
      deletedWithParent: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    enrich: (row) => ({
      ...row,
      status: db.statuses.find(({ id }) => id === row.statusId),
      project: findProject(row.projectId),
      labels: db.taskLabels.filter(({ taskId }) => taskId === row.id),
      sprint: db.sprints.find(({ id }) => id === row.sprintId) ?? null,
      parent: db.tasks.find(({ id }) => id === row.parentId) ?? null,
    }),
    onDelete: (row) => {
      removeWhere(db.taskEvents, ({ taskId }) => taskId === row.id)
      removeWhere(db.taskComments, ({ taskId }) => taskId === row.id)
      removeWhere(db.timeEntries, ({ taskId }) => taskId === row.id)
      removeWhere(db.taskTimers, ({ taskId }) => taskId === row.id)
      removeWhere(db.taskLabels, ({ taskId }) => taskId === row.id)
      removeWhere(
        db.taskLinks,
        ({ fromTaskId, toTaskId }) => fromTaskId === row.id || toTaskId === row.id,
      )
      removeTasks(({ parentId }) => parentId === row.id)
    },
  }),
  taskEvent: createModel({
    rows: db.taskEvents,
    unique: [],
    defaults: () => ({
      id: randomUUID(),
      before: null,
      after: null,
      createdAt: new Date(),
    }),
  }),
  taskComment: createModel({
    rows: db.taskComments,
    unique: [],
    defaults: () => ({ id: randomUUID(), editedAt: null, createdAt: new Date() }),
  }),
  timeEntry: createModel({
    rows: db.timeEntries,
    unique: [],
    enrich: (row) => ({
      ...row,
      task: db.tasks.find(({ id }) => id === row.taskId),
    }),
    defaults: () => ({
      id: randomUUID(),
      note: '',
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
  }),
  taskTimer: createModel({
    rows: db.taskTimers,
    unique: [['userId']],
    defaults: () => ({ id: randomUUID() }),
    enrich: (row) => {
      const task = db.tasks.find(({ id }) => id === row.taskId)
      const project = db.projects.find(({ id }) => id === task?.projectId)

      return {
        ...row,
        task: task && {
          ...task,
          project: project && {
            ...project,
            workspace: db.workspaces.find(({ id }) => id === project.workspaceId),
          },
        },
      }
    },
  }),
  notification: createModel({
    rows: db.notifications,
    unique: [],
    defaults: () => ({ id: randomUUID(), readAt: null, createdAt: new Date() }),
  }),
  savedItem: createModel({
    rows: db.savedItems,
    unique: [],
    defaults: () => ({
      id: randomUUID(),
      taskId: null,
      projectId: null,
      createdAt: new Date(),
    }),
    enrich: (row) => {
      const task = db.tasks.find(({ id }) => id === row.taskId)

      return {
        ...row,
        task: task && { ...task, project: findProject(task.projectId) },
        project: findProject(row.projectId) ?? null,
      }
    },
  }),
  taskWatcher: createModel({
    rows: db.taskWatchers,
    unique: [['taskId', 'userId']],
    defaults: () => ({ unwatchedAt: null, createdAt: new Date() }),
    enrich: (row) => {
      const task = db.tasks.find(({ id }) => id === row.taskId)

      return {
        ...row,
        task: task && { ...task, project: findProject(task.projectId) },
      }
    },
  }),
  passwordResetLink: createModel({
    rows: db.passwordResetLinks,
    unique: [['tokenHash']],
    defaults: () => ({ id: randomUUID(), usedAt: null }),
  }),
  auditEvent: createModel({
    rows: db.auditEvents,
    unique: [],
    defaults: () => ({
      id: randomUUID(),
      targetId: null,
      workspaceId: null,
      reason: null,
      details: null,
      createdAt: new Date(),
    }),
  }),
}

function snapshotRows() {
  const stores: object[][] = Object.values(db)

  return stores.map((rows) => ({
    rows,
    items: rows.map((row) => ({ row: row as Row, copy: { ...row } })),
  }))
}

function restoreRows(snapshot: ReturnType<typeof snapshotRows>) {
  for (const { rows, items } of snapshot) {
    for (const { row, copy } of items) {
      for (const key of Object.keys(row)) Reflect.deleteProperty(row, key)

      Object.assign(row, copy)
    }

    rows.splice(0, rows.length, ...items.map(({ row }) => row))
  }
}

interface RawStatement {
  sql: string
  values: unknown[]
}

function applyRankUpdate({ sql, values }: RawStatement): number {
  const [projectId] = values.slice(-1)

  const ranks = new Map<unknown, string>()

  for (let index = 0; index < values.length - 1; index += 2) {
    ranks.set(values[index], String(values[index + 1]))
  }

  const rows: {
    id: string
    projectId: string
    rank: string
    deletedAt?: Date | null
  }[] = sql.includes('UPDATE tasks') ? db.tasks : db.statuses

  let count = 0

  for (const row of rows) {
    const rank = ranks.get(row.id)

    if (rank === undefined || row.projectId !== projectId || row.deletedAt) continue

    row.rank = rank
    count += 1
  }

  return count
}

function isRawStatement(query: unknown): query is RawStatement {
  return (
    typeof query === 'object' &&
    query !== null &&
    'sql' in query &&
    typeof query.sql === 'string' &&
    'values' in query &&
    Array.isArray(query.values)
  )
}

function applyTimerDelete({ values }: RawStatement): { id: string }[] {
  const [ids] = values

  if (!Array.isArray(ids)) return []

  const deleted = db.taskTimers.filter(({ id }) => ids.includes(id))

  removeWhere(db.taskTimers, ({ id }) => ids.includes(id))

  return deleted.map(({ id }) => ({ id }))
}

function applyRawQuery(query: unknown): unknown[] {
  if (isRawStatement(query) && query.sql.includes('DELETE FROM task_timers')) {
    return applyTimerDelete(query)
  }

  return []
}

const client = {
  ...models,
  $queryRaw: vi.fn<(query?: unknown) => Promise<unknown[]>>((query) =>
    Promise.resolve(applyRawQuery(query)),
  ),
  $executeRaw: vi.fn((statement: RawStatement) =>
    Promise.resolve(applyRankUpdate(statement)),
  ),
}

export const fakePrisma = {
  ...client,
  db: client,
  runTransaction: vi.fn(async (run: () => Promise<unknown>) => {
    const snapshot = snapshotRows()

    try {
      return await run()
    } catch (error) {
      restoreRows(snapshot)

      throw error
    }
  }),
}

export function resetFakePrisma() {
  const stores: object[][] = Object.values(db)

  for (const rows of stores) rows.length = 0

  fakePrisma.runTransaction.mockClear()
  fakePrisma.$queryRaw.mockReset()
  fakePrisma.$executeRaw.mockClear()

  for (const model of Object.values(models)) {
    for (const method of Object.values(model)) {
      if (vi.isMockFunction(method)) method.mockClear()
    }
  }
}
