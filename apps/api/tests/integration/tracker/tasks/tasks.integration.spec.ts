import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  DEFAULT_LANGUAGE,
  DEFAULT_STATUSES,
  taskResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@tasks-integration.test'

const PARALLEL_CREATES = 12

const PARALLEL_MOVES = 8

const DEFAULT_SET = DEFAULT_STATUSES[DEFAULT_LANGUAGE]

const BACKLOG: string = DEFAULT_SET[0].name
const DONE: string = DEFAULT_SET[4].name

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectsPath(team: Pick<Team, 'slug'>) {
  return `${WORKSPACES_PATH}/${team.slug}/projects`
}

function tasksPath(team: Pick<Team, 'slug'>, key = PROJECT_KEY) {
  return `${projectsPath(team)}/${key}/tasks`
}

function postTask({ token }: Session, team: Pick<Team, 'slug'>, title: string) {
  return request(server)
    .post(tasksPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send({ title })
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the tasks of a project on PostgreSQL', () => {
  test('two tasks created at the same moment never get the same number', async () => {
    const team = await createTeam()

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    const responses = await Promise.all(
      Array.from({ length: PARALLEL_CREATES }, (_, index) =>
        postTask(team.owner, team, `Task ${index}`),
      ),
    )

    const numbers = responses.map(
      ({ body }) => taskResponseSchema.parse(body).task.number,
    )

    const ranks = (
      await prisma.db.task.findMany({
        where: { projectId: project.id },
        select: { rank: true },
      })
    ).map(({ rank }) => rank)

    expect(responses.map(({ status }) => status)).toEqual(
      Array.from({ length: PARALLEL_CREATES }, () => 201),
    )
    expect(numbers.toSorted((first, second) => first - second)).toEqual(
      Array.from({ length: PARALLEL_CREATES }, (_, index) => index + 1),
    )
    expect(new Set(ranks).size).toBe(PARALLEL_CREATES)
  })

  test('a deleted number is never handed out again', async () => {
    const team = await createTeam()

    await createProject(server, team, PROJECT_KEY, { name: 'Website' })
    await postTask(team.owner, team, 'First')
    await postTask(team.owner, team, 'Second')

    const deleted = await request(server)
      .delete(`${tasksPath(team)}/2`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const response = await postTask(team.owner, team, 'Third')

    expect(deleted.status).toBe(204)
    expect(taskResponseSchema.parse(response.body).task.key).toBe('WEB-3')
  })

  test('a due date is a calendar date and an estimate comes back as sent', async () => {
    const team = await createTeam()

    await createProject(server, team, PROJECT_KEY, { name: 'Website' })

    const response = await request(server)
      .post(tasksPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Plan', dueDate: '2026-12-31', estimateMinutes: 2400 })

    const patched = await request(server)
      .patch(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ dueDate: '2027-02-28' })

    expect(taskResponseSchema.parse(response.body).task).toMatchObject({
      dueDate: '2026-12-31',
      estimateMinutes: 2400,
    })
    expect(taskResponseSchema.parse(patched.body).task.dueDate).toBe('2027-02-28')
  })

  test('deleting a parent for good deletes its subtasks, and a project goes with its tasks', async () => {
    const team = await createTeam()

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    const parent = await postTask(team.owner, team, 'Parent')

    const { id: parentId } = taskResponseSchema.parse(parent.body).task

    await request(server)
      .post(tasksPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Child', parentId })

    await postTask(team.owner, team, 'Lone')

    await request(server)
      .delete(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    await request(server)
      .delete(`${tasksPath(team).replace(/\/tasks$/, '')}/trash/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const remaining = await prisma.db.task.findMany({
      where: { projectId: project.id },
      select: { title: true },
    })

    const deletedProject = await request(server)
      .delete(`${projectsPath(team)}/WEB`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ key: PROJECT_KEY })

    const left = await prisma.db.task.count({ where: { projectId: project.id } })

    expect(remaining.map(({ title }) => title)).toEqual(['Lone'])
    expect(deletedProject.status).toBe(204)
    expect(left).toBe(0)
  })

  test('a status that holds tasks is deleted through moveTo, and the tasks follow', async () => {
    const team = await createTeam()

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    await postTask(team.owner, team, 'First')

    const statuses = await prisma.db.status.findMany({
      where: { projectId: project.id },
      orderBy: { rank: 'asc' },
      select: { id: true, name: true },
    })

    const statusIdOf = (name: string) =>
      statuses.find((status) => status.name === name)?.id ?? ''

    const path = `${projectsPath(team)}/WEB/statuses/${statusIdOf(BACKLOG)}`

    const refused = await request(server)
      .delete(path)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const moved = await request(server)
      .delete(`${path}?moveTo=${statusIdOf(DONE)}`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const task = await prisma.db.task.findFirstOrThrow({
      where: { projectId: project.id },
      select: { statusId: true, closedAt: true },
    })

    expect(refused.status).toBe(400)
    expect(moved.status).toBe(204)
    expect(task.statusId).toBe(statusIdOf(DONE))
    expect(task.closedAt).toBeInstanceOf(Date)
  })

  test('a member removed from the workspace is cleared as the assignee', async () => {
    const team = await createTeam()

    const member = await addMember(team, 'member')

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    await request(server)
      .post(tasksPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Assigned', assigneeId: member.id })

    const removed = await request(server)
      .delete(`${WORKSPACES_PATH}/${team.slug}/members/${member.id}`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const task = await prisma.db.task.findFirstOrThrow({
      where: { projectId: project.id },
      select: { assigneeId: true },
    })

    expect(removed.status).toBe(204)
    expect(task.assigneeId).toBeNull()
  })

  test('the numbers of two projects are counted apart', async () => {
    const team = await createTeam()

    await createProject(server, team, PROJECT_KEY, { name: 'Website' })

    await request(server)
      .post(projectsPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ name: 'Mobile', key: 'MOB' })

    await postTask(team.owner, team, 'First')

    const response = await request(server)
      .post(tasksPath(team, 'MOB'))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'In another project' })

    expect(taskResponseSchema.parse(response.body).task.key).toBe('MOB-1')
  })

  test('cards moved into the same place at the same moment get different ranks', async () => {
    const team = await createTeam()

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    for (let index = 0; index < PARALLEL_MOVES + 2; index++) {
      await postTask(team.owner, team, `Task ${index}`)
    }

    const first = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id },
      orderBy: { rank: 'asc' },
      select: { id: true },
    })

    const [above, below] = await prisma.db.task.findMany({
      where: { projectId: project.id, number: { in: [1, 2] } },
      orderBy: { number: 'asc' },
      select: { id: true },
    })

    const slot = { statusId: first.id, beforeId: above?.id, afterId: below?.id }

    const moves = Array.from({ length: PARALLEL_MOVES }, (_, index) =>
      request(server)
        .post(`${tasksPath(team)}/${index + 3}/move`)
        .set('Authorization', `Bearer ${team.owner.token}`)
        .send(slot),
    )

    const responses = await Promise.all(moves)

    const column = await prisma.db.task.findMany({
      where: { projectId: project.id, statusId: first.id },
      select: { number: true, rank: true },
      orderBy: [{ rank: 'asc' }, { id: 'asc' }],
    })

    expect(responses.map(({ status }) => status)).toEqual(
      Array.from({ length: PARALLEL_MOVES }, () => 200),
    )
    expect(new Set(column.map(({ rank }) => rank)).size).toBe(PARALLEL_MOVES + 2)
    expect(column.at(0)?.number).toBe(1)
    expect(column.at(-1)?.number).toBe(2)
  })

  test('a move writes a status change, sets closedAt and the board and the list agree', async () => {
    const team = await createTeam()

    const project = await createProject(server, team, PROJECT_KEY, {
      name: 'Website',
    })

    await postTask(team.owner, team, 'First')

    const done = await prisma.db.status.findFirstOrThrow({
      where: { projectId: project.id, category: 'done' },
      select: { id: true },
    })

    const moved = await request(server)
      .post(`${tasksPath(team)}/1/move`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ statusId: done.id })

    const board = await request(server)
      .get(`${projectsPath(team)}/WEB/board`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const events = await prisma.db.taskEvent.findMany({
      where: { task: { projectId: project.id } },
      select: { type: true },
      orderBy: { createdAt: 'asc' },
    })

    expect(moved.status).toBe(200)
    expect(taskResponseSchema.parse(moved.body).task.closedAt).not.toBeNull()
    expect(boardResponseSchema.parse(board.body).tasks).toHaveLength(1)
    expect(events.map(({ type }) => type)).toEqual(['created', 'status_changed'])
  })
})
