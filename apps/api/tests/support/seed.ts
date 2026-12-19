import { randomUUID } from 'node:crypto'
import {
  rankBetween,
  WORKSPACE_ROLE,
  type StatusCategory,
  type TaskEventChange,
  type WorkspaceRole,
} from '@atrium/shared'
import { hashToken, withInitialRanks } from '@shared/utils'
import {
  db,
  type StoredLabel,
  type StoredProject,
  type StoredProjectGuest,
  type StoredSprint,
  type StoredStatus,
  type StoredTask,
  type StoredTaskComment,
  type StoredTaskEvent,
  type StoredTaskLabel,
  type StoredTaskLink,
  type StoredTaskTemplate,
  type StoredTaskTemplateLabel,
  type StoredTaskTimer,
  type StoredTimeEntry,
  type StoredUser,
} from './fake-prisma'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

export const ROLE_ORDER: WorkspaceRole[] = [OWNER, ADMIN, MEMBER, GUEST]

const ONE_SECOND_MS = 1000

export function addUser(name: string, changes: Partial<StoredUser> = {}) {
  const user: StoredUser = {
    id: randomUUID(),
    email: `${name.toLowerCase()}@example.com`,
    name,
    language: 'uk',
    theme: 'system',
    textSize: 'standard',
    highContrast: false,
    underlineLinks: false,
    reduceMotion: false,
    passwordHash: 'hash',
    bannedAt: null,
    banReason: null,
    lastWorkspaceId: null,
    createdAt: new Date(),
    ...changes,
  }

  db.users.push(user)

  return user
}

export function addWorkspace(slug: string, name = slug) {
  const workspace = { id: randomUUID(), name, slug, createdAt: new Date() }

  db.workspaces.push(workspace)

  return workspace
}

export function addProject(
  workspaceId: string,
  key: string,
  changes: Partial<StoredProject> = {},
) {
  const latest = Math.max(0, ...db.projects.map(({ createdAt }) => +createdAt))

  const project: StoredProject = {
    id: randomUUID(),
    workspaceId,
    name: `Project ${key}`,
    key,
    description: '',
    archivedAt: null,
    sprintsEnabled: false,
    taskCounter: 0,
    sprintCounter: 0,
    createdAt: new Date(latest + ONE_SECOND_MS),
    updatedAt: new Date(latest + ONE_SECOND_MS),
    ...changes,
  }

  db.projects.push(project)

  return project
}

export function addStatus(
  projectId: string,
  rank: string,
  changes: Partial<StoredStatus> = {},
) {
  const status: StoredStatus = {
    id: randomUUID(),
    projectId,
    name: `Status ${rank}`,
    color: 'gray',
    category: 'started',
    rank,
    createdAt: new Date(),
    ...changes,
  }

  db.statuses.push(status)

  return status
}

export function addStatuses(projectId: string, categories: StatusCategory[]) {
  return withInitialRanks(
    categories.map((category, index) => ({ category, name: `Status ${index}` })),
  ).map(({ rank, ...changes }) => addStatus(projectId, rank, changes))
}

export function addLabel(
  projectId: string,
  name: string,
  changes: Partial<StoredLabel> = {},
) {
  const label: StoredLabel = {
    id: randomUUID(),
    projectId,
    name,
    nameKey: name.toLowerCase(),
    color: 'gray',
    createdAt: new Date(),
    ...changes,
  }

  db.labels.push(label)

  return label
}

export function addTaskLabel(taskId: string, labelId: string) {
  const taskLabel: StoredTaskLabel = { taskId, labelId }

  db.taskLabels.push(taskLabel)

  return taskLabel
}

export function addTaskTemplate(
  projectId: string,
  name: string,
  changes: Partial<StoredTaskTemplate> = {},
) {
  const template: StoredTaskTemplate = {
    id: randomUUID(),
    projectId,
    name,
    nameKey: name.toLowerCase(),
    titlePrefix: '',
    description: '',
    priority: 'none',
    estimateMinutes: null,
    points: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  db.taskTemplates.push(template)

  return template
}

export function addTaskTemplateLabel(templateId: string, labelId: string) {
  const templateLabel: StoredTaskTemplateLabel = { templateId, labelId }

  db.taskTemplateLabels.push(templateLabel)

  return templateLabel
}

export function listStatuses(projectId: string) {
  return db.statuses
    .filter((status) => status.projectId === projectId)
    .toSorted((first, second) => (first.rank < second.rank ? -1 : 1))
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

export function addSprint(
  project: Pick<StoredProject, 'id' | 'sprintCounter'>,
  changes: Partial<StoredSprint> = {},
) {
  const number = project.sprintCounter + 1

  const sprint: StoredSprint = {
    id: randomUUID(),
    projectId: project.id,
    number,
    name: `Sprint ${number}`,
    goal: '',
    startDate: null,
    endDate: null,
    state: 'planned',
    startPoints: null,
    completedPoints: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  project.sprintCounter = Math.max(project.sprintCounter, sprint.number)
  db.sprints.push(sprint)

  return sprint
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

export function join(userId: string, workspaceId: string, role: WorkspaceRole) {
  const latest = Math.max(0, ...db.memberships.map(({ createdAt }) => +createdAt))

  db.memberships.push({
    id: randomUUID(),
    userId,
    workspaceId,
    role,
    createdAt: new Date(latest + ONE_SECOND_MS),
  })
}

export function addProjectGuest(project: StoredProject, userId: string) {
  const { id: projectId, workspaceId } = project

  const membership = db.memberships.find(
    (row) => row.userId === userId && row.workspaceId === workspaceId,
  )

  if (!membership) throw new Error('The user is not a member of the workspace')

  const guest: StoredProjectGuest = {
    id: randomUUID(),
    projectId,
    membershipId: membership.id,
    createdAt: new Date(Date.now() + db.projectGuests.length * ONE_SECOND_MS),
  }

  db.projectGuests.push(guest)

  return guest
}

export function seedTeam(slug: string, name = slug) {
  const { id: teamId } = addWorkspace(slug, name)

  const users = {
    [OWNER]: addUser('Owen'),
    [ADMIN]: addUser('Alice'),
    [MEMBER]: addUser('Mia'),
    [GUEST]: addUser('Gus'),
  }

  for (const role of ROLE_ORDER) join(users[role].id, teamId, role)

  return { teamId, users }
}

export function roleOf(userId: string, workspaceId: string) {
  return db.memberships.find(
    (membership) =>
      membership.userId === userId && membership.workspaceId === workspaceId,
  )?.role
}

export function userByEmail(email: string) {
  return db.users.find((user) => user.email === email)
}

export function banUser(email: string) {
  const user = userByEmail(email)

  if (user) user.bannedAt = new Date()
}

export function refreshTokenOf(token: string) {
  return db.refreshTokens.find(({ tokenHash }) => tokenHash === hashToken(token))
}

export function setRotatedAgo(token: string, milliseconds: number) {
  const row = refreshTokenOf(token)

  if (row) row.rotatedAt = new Date(Date.now() - milliseconds)
}

export function addTimeEntry(
  taskId: string,
  authorId: string,
  changes: Partial<StoredTimeEntry> = {},
) {
  const entry: StoredTimeEntry = {
    id: randomUUID(),
    taskId,
    authorId,
    date: new Date('2026-12-11'),
    minutes: 30,
    note: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  db.timeEntries.push(entry)

  return entry
}

export function addTaskTimer(
  taskId: string,
  userId: string,
  changes: Partial<StoredTaskTimer> = {},
) {
  const timer: StoredTaskTimer = {
    id: randomUUID(),
    userId,
    taskId,
    date: new Date('2026-12-11'),
    startedAt: new Date('2026-12-11T10:00:00.000Z'),
    ...changes,
  }

  db.taskTimers.push(timer)

  return timer
}
