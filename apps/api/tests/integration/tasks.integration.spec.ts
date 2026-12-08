import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { projectResponseSchema, taskResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createIntegrationApp,
  createIntegrationHelpers,
  type Session,
  type Team,
} from '../support/integration'
import { WORKSPACES_PATH } from '../support/requests'

const EMAIL_DOMAIN = '@tasks-integration.test'

const WEBSITE = { name: 'Website', key: 'WEB' }

const PARALLEL_CREATES = 12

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

function tasksPath(team: Pick<Team, 'slug'>, key = 'WEB') {
  return `${projectsPath(team)}/${key}/tasks`
}

async function createProject({ token }: Session, team: Pick<Team, 'slug'>) {
  const response = await request(server)
    .post(projectsPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(WEBSITE)

  return projectResponseSchema.parse(response.body).project
}

function createTask({ token }: Session, team: Pick<Team, 'slug'>, title: string) {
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

    const project = await createProject(team.owner, team)

    const responses = await Promise.all(
      Array.from({ length: PARALLEL_CREATES }, (_, index) =>
        createTask(team.owner, team, `Task ${index}`),
      ),
    )

    const numbers = responses.map(
      ({ body }) => taskResponseSchema.parse(body).task.number,
    )

    const ranks = (
      await prisma.task.findMany({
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

    await createProject(team.owner, team)
    await createTask(team.owner, team, 'First')
    await createTask(team.owner, team, 'Second')

    const deleted = await request(server)
      .delete(`${tasksPath(team)}/2`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const response = await createTask(team.owner, team, 'Third')

    expect(deleted.status).toBe(204)
    expect(taskResponseSchema.parse(response.body).task.key).toBe('WEB-3')
  })

  test('a due date is a calendar date and an estimate comes back as sent', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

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

  test('deleting a parent deletes its subtasks, and a project goes with its tasks', async () => {
    const team = await createTeam()

    const project = await createProject(team.owner, team)

    const parent = await createTask(team.owner, team, 'Parent')

    const { id: parentId } = taskResponseSchema.parse(parent.body).task

    await request(server)
      .post(tasksPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Child', parentId })

    await createTask(team.owner, team, 'Lone')

    await request(server)
      .delete(`${tasksPath(team)}/1`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const remaining = await prisma.task.findMany({
      where: { projectId: project.id },
      select: { title: true },
    })

    const deletedProject = await request(server)
      .delete(`${projectsPath(team)}/WEB`)
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ key: 'WEB' })

    const left = await prisma.task.count({ where: { projectId: project.id } })

    expect(remaining.map(({ title }) => title)).toEqual(['Lone'])
    expect(deletedProject.status).toBe(204)
    expect(left).toBe(0)
  })

  test('a status that holds tasks is deleted through moveTo, and the tasks follow', async () => {
    const team = await createTeam()

    const project = await createProject(team.owner, team)

    await createTask(team.owner, team, 'First')

    const statuses = await prisma.status.findMany({
      where: { projectId: project.id },
      orderBy: { rank: 'asc' },
      select: { id: true, name: true },
    })

    const statusIdOf = (name: string) =>
      statuses.find((status) => status.name === name)?.id ?? ''

    const path = `${projectsPath(team)}/WEB/statuses/${statusIdOf('Backlog')}`

    const refused = await request(server)
      .delete(path)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const moved = await request(server)
      .delete(`${path}?moveTo=${statusIdOf('Done')}`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const task = await prisma.task.findFirstOrThrow({
      where: { projectId: project.id },
      select: { statusId: true, closedAt: true },
    })

    expect(refused.status).toBe(400)
    expect(moved.status).toBe(204)
    expect(task.statusId).toBe(statusIdOf('Done'))
    expect(task.closedAt).toBeInstanceOf(Date)
  })

  test('a member removed from the workspace is cleared as the assignee', async () => {
    const team = await createTeam()

    const member = await addMember(team, 'member')

    const project = await createProject(team.owner, team)

    await request(server)
      .post(tasksPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'Assigned', assigneeId: member.id })

    const removed = await request(server)
      .delete(`${WORKSPACES_PATH}/${team.slug}/members/${member.id}`)
      .set('Authorization', `Bearer ${team.owner.token}`)

    const task = await prisma.task.findFirstOrThrow({
      where: { projectId: project.id },
      select: { assigneeId: true },
    })

    expect(removed.status).toBe(204)
    expect(task.assigneeId).toBeNull()
  })

  test('the numbers of two projects are counted apart', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    await request(server)
      .post(projectsPath(team))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ name: 'Mobile', key: 'MOB' })

    await createTask(team.owner, team, 'First')

    const response = await request(server)
      .post(tasksPath(team, 'MOB'))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ title: 'In another project' })

    expect(taskResponseSchema.parse(response.body).task.key).toBe('MOB-1')
  })
})
