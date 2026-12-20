import { randomUUID } from 'node:crypto'
import { rankBetween, WORKSPACE_ROLE, type TaskEventChange } from '@atrium/shared'
import { ONE_SECOND_MS, TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import {
  db,
  type StoredProject,
  type StoredTask,
  type StoredTaskComment,
  type StoredTaskEvent,
  type StoredTaskLabel,
  type StoredTaskLink,
} from '@tests/support/fake-prisma'
import { addProject, addStatuses } from './projects'
import { seedTeam } from './workspaces'

export function addTaskLabel(taskId: string, labelId: string) {
  const taskLabel: StoredTaskLabel = { taskId, labelId }

  db.taskLabels.push(taskLabel)

  return taskLabel
}

export function addTask(
  project: StoredProject,
  statusId: string,
  creatorId: string,
  changes: Partial<StoredTask> = {},
) {
  const number = project.taskCounter + 1

  const lastTask = db.tasks
    .filter(({ projectId }) => projectId === project.id)
    .toSorted((first, second) => (first.rank < second.rank ? -1 : 1))
    .at(-1)

  const task: StoredTask = {
    id: randomUUID(),
    projectId: project.id,
    number,
    title: `Task ${number}`,
    description: '',
    statusId,
    assigneeId: null,
    creatorId,
    dueDate: null,
    estimateMinutes: null,
    priority: 'none',
    points: null,
    sprintId: null,
    parentId: null,
    rank: rankBetween(lastTask?.rank ?? null, null),
    closedAt: null,
    deletedAt: null,
    deletedById: null,
    deletedWithParent: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  project.taskCounter = Math.max(project.taskCounter, task.number)
  db.tasks.push(task)

  return task
}

export function addTaskLink(
  fromTaskId: string,
  toTaskId: string,
  type: StoredTaskLink['type'],
  createdById: string,
) {
  const link: StoredTaskLink = {
    id: randomUUID(),
    fromTaskId,
    toTaskId,
    type,
    createdById,
    createdAt: new Date(Date.now() + db.taskLinks.length * ONE_SECOND_MS),
  }

  db.taskLinks.push(link)

  return link
}

export function addComment(
  taskId: string,
  authorId: string,
  changes: Partial<StoredTaskComment> = {},
) {
  const comment: StoredTaskComment = {
    id: randomUUID(),
    taskId,
    authorId,
    body: 'A comment',
    createdAt: new Date(),
    editedAt: null,
    ...changes,
  }

  db.taskComments.push(comment)

  return comment
}

export function addTaskEvent(
  taskId: string,
  actorId: string,
  change: TaskEventChange,
  createdAt = new Date(),
  id: string = randomUUID(),
) {
  const event: StoredTaskEvent = { id, taskId, actorId, createdAt, ...change }

  db.taskEvents.push(event)

  return event
}

export function taskEventsOf(taskId: string) {
  return db.taskEvents
    .filter((event) => event.taskId === taskId)
    .map(({ type, actorId, before, after }) => ({ type, actorId, before, after }))
}

export function seedCommentedTask() {
  const seeded = seedTaskProject()

  const task = addTask(
    seeded.project,
    seeded.statuses[0]?.id ?? '',
    seeded.users[WORKSPACE_ROLE.OWNER].id,
  )

  return { ...seeded, task }
}

export function seedTaskProject() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  const project = addProject(teamId, PROJECT_KEY)

  const statuses = addStatuses(project.id, [
    'backlog',
    'unstarted',
    'started',
    'done',
    'canceled',
  ])

  return { teamId, users, project, statuses }
}

export function seedLinkedTasks() {
  const seeded = seedTaskProject()

  const [backlog = '', , , done = ''] = seeded.statuses.map(({ id }) => id)

  const ownerId = seeded.users[WORKSPACE_ROLE.OWNER].id

  const first = addTask(seeded.project, backlog, ownerId)

  const second = addTask(seeded.project, backlog, ownerId)

  return { ...seeded, backlog, done, first, second }
}

export function trashedIds() {
  return db.tasks.filter(({ deletedAt }) => deletedAt !== null).map(({ id }) => id)
}

export const TRASHED_AT = new Date('2026-12-15T10:00:00.000Z')

export function seedTrash() {
  const seeded = seedTaskProject()

  const statusId = seeded.statuses[0]?.id ?? ''

  const ownerId = seeded.users[WORKSPACE_ROLE.OWNER].id

  const trash = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(seeded.project, statusId, ownerId, {
      deletedAt: TRASHED_AT,
      deletedById: ownerId,
      ...changes,
    })

  const live = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(seeded.project, statusId, ownerId, changes)

  return { ...seeded, statusId, ownerId, trash, live }
}
