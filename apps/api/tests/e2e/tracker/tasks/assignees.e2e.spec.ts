import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const MEMBERS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/members`

let app: INestApplication
let jwtService: JwtService
let server: App

function seed() {
  const seeded = seedTaskProject()

  const [statusId = ''] = seeded.statuses.map(({ id }) => id)

  const otherProject = addProject(seeded.teamId, 'OTH')

  const [otherStatus] = addStatuses(otherProject.id, ['backlog', 'done'])

  return { ...seeded, statusId, otherProject, otherStatusId: otherStatus?.id ?? '' }
}

function assigneesOf(...tasks: { assigneeId: string | null }[]) {
  return tasks.map(({ assigneeId }) => assigneeId)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('a member removed from the workspace', () => {
  test('is cleared as the assignee of the tasks of every project of the workspace', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    const first = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const second = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const kept = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[ADMIN].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expect(assigneesOf(first, second, kept)).toEqual([null, null, users[ADMIN].id])
  })

  test('stays the assignee of the tasks of another workspace', async () => {
    const { users, statusId, project } = seed()

    const { id: otherWorkspaceId } = addWorkspace('other')

    join(users[MEMBER].id, otherWorkspaceId, MEMBER)

    const foreignProject = addProject(otherWorkspaceId, PROJECT_KEY)

    const [foreignStatus] = addStatuses(foreignProject.id, ['backlog', 'done'])

    const own = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const foreign = addTask(
      foreignProject,
      foreignStatus?.id ?? '',
      users[OWNER].id,
      {
        assigneeId: users[MEMBER].id,
      },
    )

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(assigneesOf(own, foreign)).toEqual([null, users[MEMBER].id])
  })

  test('is cleared when they leave the workspace themselves', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[MEMBER].id,
      `${MEMBERS_PATH}/me`,
    )

    expect(response.status).toBe(204)
    expect(task.assigneeId).toBeNull()
  })

  test('keeps the tasks they created', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[MEMBER].id)

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(task.creatorId).toBe(users[MEMBER].id)
    expect(db.tasks).toHaveLength(1)
  })
})

describe('a member whose role changes', () => {
  test('is cleared as the assignee everywhere when they become a guest', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    const first = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const second = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
      { role: GUEST },
    )

    expect(response.status).toBe(200)
    expect(assigneesOf(first, second)).toEqual([null, null])
  })

  test('stays the assignee when they become an admin', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
      { role: ADMIN },
    )

    expect(task.assigneeId).toBe(users[MEMBER].id)
  })

  test('is still the assignee of their tasks when a guest becomes a member', async () => {
    const { users, project, statusId } = seed()

    addProjectGuest(project, users[GUEST].id)

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[GUEST].id}`,
      { role: MEMBER },
    )

    expect(response.status).toBe(200)
    expect(task.assigneeId).toBe(users[GUEST].id)
  })
})

describe('a guest removed from a project', () => {
  test('is cleared as the assignee of the tasks of that project only', async () => {
    const { users, project, otherProject, statusId, otherStatusId } = seed()

    addProjectGuest(project, users[GUEST].id)
    addProjectGuest(otherProject, users[GUEST].id)

    const removedFrom = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const keptIn = addTask(otherProject, otherStatusId, users[OWNER].id, {
      assigneeId: users[GUEST].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect(response.status).toBe(204)
    expect(assigneesOf(removedFrom, keptIn)).toEqual([null, users[GUEST].id])
  })

  test('leaves the assignees alone when the guest was not in the project', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(task.assigneeId).toBe(users[MEMBER].id)
  })
})
