import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  errorResponseSchema,
  projectResponseSchema,
  statusesResponseSchema,
  taskDetailResponseSchema,
  taskFeedResponseSchema,
  taskLinksResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@task-links-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function callAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

function projectPath(team: Pick<Team, 'slug'>, key = '', suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${key && `/${key}`}${suffix}`
}

async function createProject(team: Team, key: string) {
  const response = await callAs('post', team.owner, projectPath(team), {
    name: `Project ${key}`,
    key,
  })

  return projectResponseSchema.parse(response.body).project
}

async function createTask(team: Team, key: string, title: string) {
  const response = await callAs(
    'post',
    team.owner,
    projectPath(team, key, '/tasks'),
    {
      title,
    },
  )

  return taskResponseSchema.parse(response.body).task
}

async function createScene() {
  const team = await createTeam('Team')

  await createProject(team, PROJECT_KEY)

  const tasks = []

  for (const title of ['One', 'Two', 'Three']) {
    tasks.push(await createTask(team, PROJECT_KEY, title))
  }

  return { team, tasks }
}

function linkPath(team: Team, number: number, suffix = '', key = PROJECT_KEY) {
  return projectPath(team, key, `/tasks/${number}/links${suffix}`)
}

function link(team: Team, number: number, type: string, taskKey: string) {
  return callAs('post', team.owner, linkPath(team, number), { type, taskKey })
}

async function doneStatusId(team: Team, key = PROJECT_KEY) {
  const response = await callAs(
    'get',
    team.owner,
    projectPath(team, key, '/statuses'),
  )

  const { statuses } = statusesResponseSchema.parse(response.body)

  return statuses.find(({ category }) => category === 'done')?.id
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the links between tasks on PostgreSQL', () => {
  test('a link shows on both tasks, with the right side', async () => {
    const { team } = await createScene()

    const created = await link(team, 1, 'blocks', 'WEB-2')

    expect(created.status).toBe(201)
    expect(taskLinksResponseSchema.parse(created.body).links.blocks).toMatchObject([
      { key: 'WEB-2', title: 'Two', statusCategory: 'backlog' },
    ])

    const blocked = await callAs(
      'get',
      team.owner,
      projectPath(team, PROJECT_KEY, '/tasks/2'),
    )

    expect(
      taskDetailResponseSchema.parse(blocked.body).links.blockedBy,
    ).toMatchObject([{ key: 'WEB-1' }])
  })

  test('the blocked task is flagged on the board and the list until the blocker is done', async () => {
    const { team } = await createScene()

    await link(team, 1, 'blocks', 'WEB-2')

    const flags = async () => {
      const board = await callAs(
        'get',
        team.owner,
        projectPath(team, PROJECT_KEY, '/board'),
      )

      return boardResponseSchema
        .parse(board.body)
        .tasks.map(({ key, isBlocked }) => [key, isBlocked])
    }

    expect(await flags()).toEqual([
      ['WEB-1', false],
      ['WEB-2', true],
      ['WEB-3', false],
    ])

    await callAs('patch', team.owner, projectPath(team, PROJECT_KEY, '/tasks/1'), {
      statusId: await doneStatusId(team),
    })

    expect(await flags()).toEqual([
      ['WEB-1', false],
      ['WEB-2', false],
      ['WEB-3', false],
    ])
  })

  test('a relation is one row and a repeat from either side is 409', async () => {
    const { team, tasks } = await createScene()

    expect((await link(team, 1, 'relates', 'WEB-2')).status).toBe(201)
    expect((await link(team, 2, 'relates', 'WEB-1')).status).toBe(409)
    expect((await link(team, 1, 'relates', 'WEB-2')).status).toBe(409)

    const rows = await prisma.db.taskLink.findMany({
      where: { fromTaskId: { in: tasks.map(({ id }) => id) } },
    })

    expect(rows).toHaveLength(1)

    const [low, high] = tasks
      .slice(0, 2)
      .map(({ id }) => id)
      .toSorted()

    expect(rows[0]).toMatchObject({ fromTaskId: low, toTaskId: high })

    const other = await callAs(
      'get',
      team.owner,
      projectPath(team, PROJECT_KEY, '/tasks/2'),
    )

    expect(taskDetailResponseSchema.parse(other.body).links.relates).toHaveLength(1)
  })

  test('a circle of blocking links of any length is 422', async () => {
    const { team } = await createScene()

    await link(team, 1, 'blocks', 'WEB-2')
    await link(team, 2, 'blocks', 'WEB-3')

    const direct = await link(team, 2, 'blocks', 'WEB-1')

    const long = await link(team, 3, 'blocks', 'WEB-1')

    expect(direct.status).toBe(422)
    expect(long.status).toBe(422)
    expect(errorResponseSchema.parse(long.body).error.details).toEqual({
      taskKey: 'LINK_CYCLE',
    })
    expect((await link(team, 1, 'blocks', 'WEB-3')).status).toBe(201)
  })

  test('a long chain of blocks is walked to its end', async () => {
    const { team } = await createScene()

    const taskCount = 30

    for (let index = 4; index <= taskCount; index++) {
      await createTask(team, PROJECT_KEY, `Task ${index}`)
    }

    for (let index = 1; index < taskCount; index++) {
      await link(team, index, 'blocks', `WEB-${index + 1}`)
    }

    const closing = await link(team, taskCount, 'blocks', 'WEB-1')

    expect(closing.status).toBe(422)
  })

  test('a link with a task of another project, and a task of another workspace is 404', async () => {
    const { team } = await createScene()

    await createProject(team, 'API')
    await createTask(team, 'API', 'Backend')

    const other = await createScene()

    expect((await link(team, 1, 'blocks', 'API-1')).status).toBe(201)

    await createProject(other.team, 'OPS')

    await createTask(other.team, 'OPS', 'Ops')

    expect((await link(team, 1, 'blocks', 'OPS-1')).status).toBe(404)
  })

  test('a task cannot be linked to itself: 422 and the CHECK of the table', async () => {
    const { team, tasks } = await createScene()

    expect((await link(team, 1, 'relates', 'WEB-1')).status).toBe(422)

    await expect(
      prisma.db.taskLink.create({
        data: {
          fromTaskId: tasks[0]?.id ?? '',
          toTaskId: tasks[0]?.id ?? '',
          type: 'relates',
          createdById: team.owner.id,
        },
      }),
    ).rejects.toThrow()
  })

  test('deleting a task for good deletes its links and removing one is in the history of both', async () => {
    const { team, tasks } = await createScene()

    const created = await link(team, 1, 'blocks', 'WEB-2')

    await link(team, 3, 'duplicates', 'WEB-2')

    const { id } = taskLinksResponseSchema.parse(created.body).links.blocks[0] ?? {}

    const removed = await callAs('delete', team.owner, linkPath(team, 1, `/${id}`))

    expect(removed.status).toBe(204)

    const feed = await callAs(
      'get',
      team.owner,
      projectPath(team, PROJECT_KEY, '/tasks/2/feed'),
    )

    const types = taskFeedResponseSchema
      .parse(feed.body)
      .items.flatMap((item) => ('type' in item ? [item.type] : []))

    expect(types).toEqual(['link_removed', 'link_added', 'link_added', 'created'])

    await callAs('delete', team.owner, projectPath(team, PROJECT_KEY, '/tasks/3'))

    await callAs('delete', team.owner, projectPath(team, PROJECT_KEY, '/trash/3'))

    expect(
      await prisma.db.taskLink.count({
        where: { OR: [{ fromTaskId: tasks[2]?.id }, { toTaskId: tasks[2]?.id }] },
      }),
    ).toBe(0)
  })

  test('a guest of one project does not see a link to a task of another project', async () => {
    const { team } = await createScene()

    await createProject(team, 'API')
    await createTask(team, 'API', 'Backend')
    await link(team, 1, 'relates', 'API-1')

    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

    await callAs('post', team.owner, projectPath(team, PROJECT_KEY, '/guests'), {
      userId: guest.id,
    })

    const opened = await callAs(
      'get',
      guest,
      projectPath(team, PROJECT_KEY, '/tasks/1'),
    )

    const owned = await callAs(
      'get',
      team.owner,
      projectPath(team, PROJECT_KEY, '/tasks/1'),
    )

    expect(taskDetailResponseSchema.parse(opened.body).links.relates).toEqual([])

    const linkId = taskDetailResponseSchema.parse(owned.body).links.relates[0]?.id

    const refused = await callAs('delete', guest, linkPath(team, 1, `/${linkId}`))

    expect(refused.status).toBe(404)
  })

  test('a member of another workspace gets 404', async () => {
    const { team } = await createScene()

    const outsider = (await createScene()).team.owner

    const response = await callAs('post', outsider, linkPath(team, 1), {
      type: 'blocks',
      taskKey: 'WEB-2',
    })

    expect(response.status).toBe(404)
  })
})
