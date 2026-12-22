import { randomUUID } from 'node:crypto'
import { rankBetween, WORKSPACE_ROLE, type TaskEventChange } from '@atrium/shared'
import type {
  Project,
  Task,
  TaskAttachment,
  TaskComment,
  TaskEvent,
  TaskLabel,
  TaskLink,
} from '@common/prisma/generated/client'
import { ONE_SECOND_MS, PROJECT_KEY } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { addProject, addStatuses } from './projects'
import { seedTeam } from './workspaces'

export function addTaskLabel(taskId: string, labelId: string) {
  const taskLabel: TaskLabel = { taskId, labelId }

  db.taskLabels.push(taskLabel)

  return taskLabel
}

export function addTask(
  project: Project,
  statusId: string,
  creatorId: string,
  changes: Partial<Task> = {},
) {
  const number = project.taskCounter + 1

  const lastTask = db.tasks
    .filter(({ projectId }) => projectId === project.id)
    .toSorted((first, second) => (first.rank < second.rank ? -1 : 1))
    .at(-1)

  const task: Task = {
    id: randomUUID(),
    projectId: project.id,
    number,
    title: `Task ${number}`,
    description: '',
    statusId,
    assigneeId: null,
    creatorId,
    dueDate: null,
    dueSoonRemindedFor: null,
    overdueRemindedFor: null,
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

export function addTaskAttachment(
  taskId: string,
  createdById: string,
  changes: Partial<TaskAttachment> = {},
) {
  const attachment: TaskAttachment = {
    id: randomUUID(),
    taskId,
    fileId: randomUUID(),
    createdById,
    createdAt: new Date(),
    ...changes,
  }

  db.taskAttachments.push(attachment)

  return attachment
}

export function addTaskLink(
  fromTaskId: string,
  toTaskId: string,
  type: TaskLink['type'],
  createdById: string,
) {
  const link: TaskLink = {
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
  changes: Partial<TaskComment> = {},
) {
  const comment: TaskComment = {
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
  const event: TaskEvent = { id, taskId, actorId, createdAt, ...change }

  db.taskEvents.push(event)

  return event
}

export function taskEventsOf(taskId: string) {
  return db.taskEvents
    .filter((event) => event.taskId === taskId)
    .map(({ type, actorId, before, after }) => ({ type, actorId, before, after }))
}

export function seedCommentedTask() {
  const taskProject = seedTaskProject()

  const task = addTask(
    taskProject.project,
    taskProject.statuses[0]?.id ?? '',
    taskProject.users[WORKSPACE_ROLE.OWNER].id,
  )

  return { ...taskProject, task }
}

export function seedTaskProject() {
  const { teamId, users } = seedTeam()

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
  const taskProject = seedTaskProject()

  const [backlog = '', , , done = ''] = taskProject.statuses.map(({ id }) => id)

  const ownerId = taskProject.users[WORKSPACE_ROLE.OWNER].id

  const first = addTask(taskProject.project, backlog, ownerId)

  const second = addTask(taskProject.project, backlog, ownerId)

  return { ...taskProject, backlog, done, first, second }
}

export function trashedIds() {
  return db.tasks.filter(({ deletedAt }) => deletedAt !== null).map(({ id }) => id)
}

export const TRASHED_AT = new Date('2026-12-15T10:00:00.000Z')

export function seedTrash() {
  const taskProject = seedTaskProject()

  const statusId = taskProject.statuses[0]?.id ?? ''

  const ownerId = taskProject.users[WORKSPACE_ROLE.OWNER].id

  const trash = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(taskProject.project, statusId, ownerId, {
      deletedAt: TRASHED_AT,
      deletedById: ownerId,
      ...changes,
    })

  const addLiveTask = (changes: Parameters<typeof addTask>[3] = {}) =>
    addTask(taskProject.project, statusId, ownerId, changes)

  return { ...taskProject, statusId, ownerId, trash, addLiveTask }
}
