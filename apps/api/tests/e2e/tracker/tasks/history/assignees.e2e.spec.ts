import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'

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

function cleared(actorId: string, assigneeId: string) {
  return {
    type: 'assignee_changed',
    actorId,
    before: { assigneeId },
    after: { assigneeId: null },
  }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the history of a member removed from the workspace', () => {
  test('holds the cleared assignee of every task of theirs, made by the remover', async () => {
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
      users[ADMIN].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(response.status).toBe(204)
    expect(taskEventsOf(first.id)).toEqual([
      cleared(users[ADMIN].id, users[MEMBER].id),
    ])
    expect(taskEventsOf(second.id)).toEqual([
      cleared(users[ADMIN].id, users[MEMBER].id),
    ])
    expect(taskEventsOf(kept.id)).toEqual([])
  })

  test('holds the actor as the member themselves when they leave', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
      assigneeId: users[MEMBER].id,
    })

    await sendAs(
      server,
      jwtService,
      'delete',
      users[MEMBER].id,
      `${MEMBERS_PATH}/me`,
    )

    expect(taskEventsOf(task.id)).toEqual([
      cleared(users[MEMBER].id, users[MEMBER].id),
    ])
  })

  test('is empty when they had no task', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[ADMIN].id })

    await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
    )

    expect(db.taskEvents).toEqual([])
  })
})

describe('the history of a member who becomes a guest', () => {
  test('holds the cleared assignee of their tasks', async () => {
    const { users, project, statusId } = seed()

    const task = addTask(project, statusId, users[OWNER].id, {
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
    expect(taskEventsOf(task.id)).toEqual([
      cleared(users[OWNER].id, users[MEMBER].id),
    ])
  })

  test('is empty when they become an admin', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[MEMBER].id })

    await sendAs(
      server,
      jwtService,
      'patch',
      users[OWNER].id,
      `${MEMBERS_PATH}/${users[MEMBER].id}`,
      { role: ADMIN },
    )

    expect(db.taskEvents).toEqual([])
  })
})

describe('the history of a guest removed from a project', () => {
  test('holds the cleared assignee of their tasks of that project only', async () => {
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
      users[ADMIN].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect(response.status).toBe(204)
    expect(taskEventsOf(removedFrom.id)).toEqual([
      cleared(users[ADMIN].id, users[GUEST].id),
    ])
    expect(taskEventsOf(keptIn.id)).toEqual([])
  })

  test('is empty when the guest was not in the project', async () => {
    const { users, project, statusId } = seed()

    addTask(project, statusId, users[OWNER].id, { assigneeId: users[MEMBER].id })

    const response = await sendAs(
      server,
      jwtService,
      'delete',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects/WEB/guests/${users[GUEST].id}`,
    )

    expect(response.status).toBe(404)
    expect(db.taskEvents).toEqual([])
  })
})
