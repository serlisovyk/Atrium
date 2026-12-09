import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  labelResponseSchema,
  labelsResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createIntegrationApp,
  createIntegrationHelpers,
  type Session,
  type Team,
} from '../support/integration'
import { WORKSPACES_PATH } from '../support/requests'

const EMAIL_DOMAIN = '@labels-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function projectsPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function labelsPath(team: Pick<Team, 'slug'>, key = 'WEB', suffix = '') {
  return projectsPath(team, `/${key}/labels${suffix}`)
}

function send(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

async function createProject(team: Team, key: string, body: object = {}) {
  const response = await send('post', team.owner, projectsPath(team), {
    name: `Project ${key}`,
    key,
    ...body,
  })

  expect(response.status).toBe(201)
}

async function namesOf(team: Team, key = 'WEB') {
  const response = await send('get', team.owner, labelsPath(team, key))

  return labelsResponseSchema.parse(response.body).labels.map(({ name }) => name)
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the labels of a project on PostgreSQL', () => {
  test('creates, lists by name, renames and deletes a label', async () => {
    const team = await createTeam()

    await createProject(team, 'WEB')

    const bug = await send('post', team.owner, labelsPath(team), {
      name: 'bug',
      color: 'red',
    })
    await send('post', team.owner, labelsPath(team), { name: 'Design' })
    await send('post', team.owner, labelsPath(team), { name: 'api' })

    expect(bug.status).toBe(201)
    expect(await namesOf(team)).toEqual(['api', 'bug', 'Design'])

    const { label } = labelResponseSchema.parse(bug.body)

    const renamed = await send(
      'patch',
      team.owner,
      labelsPath(team, 'WEB', `/${label.id}`),
      { name: 'Defect', color: 'orange' },
    )

    expect(renamed.status).toBe(200)
    expect(await namesOf(team)).toEqual(['api', 'Defect', 'Design'])

    const removed = await send(
      'delete',
      team.owner,
      labelsPath(team, 'WEB', `/${label.id}`),
    )

    expect(removed.status).toBe(204)
    expect(await namesOf(team)).toEqual(['api', 'Design'])
  })

  test('the unique index refuses a name that differs by case, 409 NAME_TAKEN', async () => {
    const team = await createTeam()

    await createProject(team, 'WEB')
    await send('post', team.owner, labelsPath(team), { name: 'Bug' })

    const response = await send('post', team.owner, labelsPath(team), {
      name: 'bUG',
    })

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      name: 'NAME_TAKEN',
    })
    expect(await namesOf(team)).toEqual(['Bug'])
  })

  test('refuses a rename to the name of another label, and keeps another project free to use it', async () => {
    const team = await createTeam()

    await createProject(team, 'WEB')
    await createProject(team, 'OTH')

    await send('post', team.owner, labelsPath(team), { name: 'bug' })

    const design = await send('post', team.owner, labelsPath(team), {
      name: 'design',
    })

    const { label } = labelResponseSchema.parse(design.body)

    const clash = await send(
      'patch',
      team.owner,
      labelsPath(team, 'WEB', `/${label.id}`),
      { name: 'BUG' },
    )

    const other = await send('post', team.owner, labelsPath(team, 'OTH'), {
      name: 'bug',
    })

    expect(clash.status).toBe(409)
    expect(other.status).toBe(201)
    expect(await namesOf(team)).toEqual(['bug', 'design'])
  })

  test('a project created from another gets its labels, and the source keeps its own', async () => {
    const team = await createTeam()

    await createProject(team, 'WEB')
    await send('post', team.owner, labelsPath(team), { name: 'bug', color: 'red' })
    await send('post', team.owner, labelsPath(team), {
      name: 'Design',
      color: 'purple',
    })

    await createProject(team, 'NEW', { copyStatusesFrom: 'WEB' })
    await createProject(team, 'BLK')

    const copied = await send('get', team.owner, labelsPath(team, 'NEW'))

    expect(labelsResponseSchema.parse(copied.body).labels).toMatchObject([
      { name: 'bug', color: 'red' },
      { name: 'Design', color: 'purple' },
    ])
    expect(await namesOf(team, 'WEB')).toEqual(['bug', 'Design'])
    expect(await namesOf(team, 'BLK')).toEqual([])
  })

  test('the labels go with a deleted project', async () => {
    const team = await createTeam()

    await createProject(team, 'WEB')
    await send('post', team.owner, labelsPath(team), { name: 'bug' })

    const project = await prisma.project.findFirstOrThrow({
      where: { workspaceId: team.id, key: 'WEB' },
      select: { id: true },
    })

    const removed = await send('delete', team.owner, projectsPath(team, '/WEB'), {
      key: 'WEB',
    })

    expect(removed.status).toBe(204)
    expect(await prisma.label.count({ where: { projectId: project.id } })).toBe(0)
  })
})
