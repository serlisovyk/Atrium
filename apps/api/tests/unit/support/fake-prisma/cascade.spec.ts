import { beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { CASCADE } from '@tests/support/fake-prisma/cascade'
import { MODELS } from '@tests/support/fake-prisma/schema'
import { addLabel, addProjectGuest, addStatuses } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import {
  addComment,
  addTask,
  addTaskEvent,
  addTaskLabel,
  addTaskLink,
  seedTaskProject,
} from '@tests/support/seed/tasks'
import { addTaskTimer, addTimeEntry } from '@tests/support/seed/time'
import { relationKey, schemaModelNames, schemaRelations } from './schema-relations'

const OUTSIDE_FAKE = ['notificationPreference']

function countRows() {
  return Object.fromEntries(
    Object.entries(db).map(([table, rows]) => [table, rows.length]),
  )
}

async function seedWorld() {
  const taskProject = seedTaskProject()

  const { project, statuses, teamId, users } = taskProject

  const ownerId = users[WORKSPACE_ROLE.OWNER].id

  const memberId = users[WORKSPACE_ROLE.MEMBER].id

  const statusId = statuses[0]?.id ?? ''

  const task = addTask(project, statusId, ownerId)

  const subtask = addTask(project, statusId, ownerId, { parentId: task.id })

  const neighbour = addTask(project, statusId, ownerId)

  const label = addLabel(project.id, 'bug')

  addTaskLabel(task.id, label.id)
  addComment(task.id, ownerId)
  addTaskEvent(task.id, ownerId, { type: 'deleted', before: null, after: null })
  addTimeEntry(task.id, ownerId)
  addTaskTimer(task.id, ownerId)
  addTaskLink(task.id, neighbour.id, 'blocks', ownerId)
  addTaskLink(neighbour.id, task.id, 'relates', ownerId)

  const template = addTaskTemplate(project.id, 'Bug report')

  addTaskTemplateLabel(template.id, label.id)
  addSprint(project)
  addProjectGuest(project, memberId)

  await fakePrisma.taskWatcher.create({
    data: { taskId: task.id, userId: memberId },
  })

  await fakePrisma.notification.create({
    data: { userId: memberId, type: 'task_assigned', taskId: task.id },
  })

  await fakePrisma.notification.create({
    data: { userId: memberId, type: 'task_assigned', projectId: project.id },
  })

  await fakePrisma.notification.create({
    data: { userId: memberId, type: 'invite_accepted', workspaceId: teamId },
  })

  await fakePrisma.savedItem.create({ data: { userId: memberId, taskId: task.id } })

  await fakePrisma.savedItem.create({
    data: { userId: memberId, projectId: project.id },
  })

  return {
    ...taskProject,
    ownerId,
    memberId,
    statusId,
    task,
    subtask,
    neighbour,
    label,
  }
}

describe('fakePrisma, deletes', () => {
  beforeEach(() => {
    resetFakePrisma()
  })

  test('a task takes everything the schema cascades from it', async () => {
    const { task, subtask, neighbour } = await seedWorld()

    await fakePrisma.task.delete({ where: { id: task.id } })

    expect(db.tasks.map(({ id }) => id)).toEqual([neighbour.id])
    expect(db.tasks.some(({ id }) => id === subtask.id)).toBe(false)

    const counts = countRows()

    expect(counts.taskLabels).toBe(0)
    expect(counts.taskComments).toBe(0)
    expect(counts.taskEvents).toBe(0)
    expect(counts.timeEntries).toBe(0)
    expect(counts.taskTimers).toBe(0)
    expect(counts.taskLinks).toBe(0)
    expect(counts.taskWatchers).toBe(0)
    expect(counts.savedItems).toBe(1)
    expect(counts.notifications).toBe(2)
  })

  test('a project takes its tasks, their rows, its notifications and saved items', async () => {
    const { project, label } = await seedWorld()

    await fakePrisma.project.delete({ where: { id: project.id } })

    const counts = countRows()

    expect(counts).toMatchObject({
      projects: 0,
      projectGuests: 0,
      statuses: 0,
      labels: 0,
      sprints: 0,
      tasks: 0,
      taskLabels: 0,
      taskComments: 0,
      taskEvents: 0,
      timeEntries: 0,
      taskTimers: 0,
      taskLinks: 0,
      taskWatchers: 0,
      taskTemplates: 0,
      taskTemplateLabels: 0,
      savedItems: 0,
      notifications: 1,
    })

    expect(db.labels.some(({ id }) => id === label.id)).toBe(false)
  })

  test('a workspace takes its members, invites, projects and notifications and clears the last workspace', async () => {
    const { teamId, ownerId } = await seedWorld()

    await fakePrisma.user.update({
      where: { id: ownerId },
      data: { lastWorkspaceId: teamId },
    })

    await fakePrisma.workspace.delete({ where: { id: teamId } })

    expect(countRows()).toMatchObject({
      workspaces: 0,
      memberships: 0,
      projectGuests: 0,
      projects: 0,
      tasks: 0,
      notifications: 0,
      savedItems: 0,
    })

    expect(db.users.find(({ id }) => id === ownerId)?.lastWorkspaceId).toBeNull()
  })

  test('a sprint delete clears the sprint of its tasks', async () => {
    const { project, task } = await seedWorld()

    const sprint = addSprint(project)

    task.sprintId = sprint.id

    await fakePrisma.sprint.delete({ where: { id: sprint.id } })

    expect(task.sprintId).toBeNull()
  })

  test('a user takes their own rows and is cleared from the tasks of others', async () => {
    const { memberId, task, neighbour } = await seedWorld()

    task.assigneeId = memberId
    neighbour.deletedById = memberId

    await fakePrisma.user.delete({ where: { id: memberId } })

    expect(db.users.some(({ id }) => id === memberId)).toBe(false)
    expect(task.assigneeId).toBeNull()
    expect(neighbour.deletedById).toBeNull()

    expect(countRows()).toMatchObject({
      memberships: 3,
      projectGuests: 0,
      taskWatchers: 0,
      notifications: 0,
      savedItems: 0,
    })
  })

  test('a user who created a task leaves it without a creator', async () => {
    const { ownerId } = await seedWorld()

    const before = countRows()

    await fakePrisma.user.delete({ where: { id: ownerId } })

    expect(db.tasks).toHaveLength(before.tasks ?? 0)
    expect(db.tasks.every(({ creatorId }) => creatorId !== ownerId)).toBe(true)
  })

  test('a status that a task uses cannot be deleted', async () => {
    const { statusId } = await seedWorld()

    const before = countRows()

    await expect(
      fakePrisma.status.delete({ where: { id: statusId } }),
    ).rejects.toMatchObject({ code: 'P2003' })

    expect(countRows()).toEqual(before)
  })

  test('a status that no task uses is deleted', async () => {
    const { project } = await seedWorld()

    const [unused] = addStatuses(project.id, ['done'])

    await fakePrisma.status.delete({ where: { id: unused?.id } })

    expect(db.statuses.some(({ id }) => id === unused?.id)).toBe(false)
  })
})

describe('CASCADE', () => {
  const modelNames = Object.keys(MODELS)

  test('every relation of the schema states its onDelete', () => {
    const missing = schemaRelations().filter(({ onDelete }) => !onDelete)

    expect(missing).toEqual([])
  })

  test('holds the onDelete of every relation between the models of the fake', () => {
    const inFake = schemaRelations().filter(
      ({ parent, child }) =>
        modelNames.includes(parent) && modelNames.includes(child),
    )

    expect(CASCADE.map(relationKey).toSorted()).toEqual(
      inFake.map(relationKey).toSorted(),
    )
  })

  test('has every model of the schema or lists it as outside the fake', () => {
    const outside = schemaModelNames().filter((name) => !modelNames.includes(name))

    expect(outside.toSorted()).toEqual(OUTSIDE_FAKE.toSorted())
  })

  test('has a delegate for every model it configures', () => {
    expect(
      Object.keys(fakePrisma.db)
        .filter((name) => name in MODELS)
        .toSorted(),
    ).toEqual(modelNames.toSorted())
  })
})
