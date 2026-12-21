import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { z } from 'zod'
import {
  formatMention,
  taskCommentResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { TASK_COMMENT_BUS_EVENT } from '@shared/constants'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { watchRowOf } from '@tests/support/domain/watchers'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  createTask,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@comment-mentions-integration.test'

const OTHER_KEY = 'OPS'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let bus: BusSpy

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

function mention({ id }: Session) {
  return formatMention(id, 'Somebody')
}

async function createScene() {
  const team = await createTeam('Team')

  const project = await createProject(api, team)

  await createProject(api, team, OTHER_KEY)

  const scene = {
    team,
    bob: await addMember(team, MEMBER),
    carol: await addMember(team, MEMBER),
    guest: await addMember(team, GUEST),
    otherGuest: await addMember(team, GUEST),
    stranger: await registerUser(),
  }

  await addGuest(api, team, scene.guest)
  await addGuest(api, team, scene.otherGuest, OTHER_KEY)

  const task = await createTask(api, team, team.owner)

  return { ...scene, task, projectId: project.id }
}

async function post(team: Team, number: number, actor: Session, body: string) {
  const response = await api
    .as(actor)
    .post(API_ROUTES.workspace(team.slug).project().task(number).comments(), {
      body,
    })

  return taskCommentResponseSchema.parse(response.body).comment
}

function edit(
  team: Team,
  number: number,
  actor: Session,
  commentId: string,
  body: string,
) {
  return api
    .as(actor)
    .patch(
      API_ROUTES.workspace(team.slug).project().task(number).comments(commentId),
      {
        body,
      },
    )
}

function mentioned() {
  return z
    .array(z.object({ userIds: z.array(z.string()) }))
    .parse(bus.sent(TASK_COMMENT_BUS_EVENT.MENTIONED))
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  bus = spyOnBus(app)
})

beforeEach(() => bus.emitAsync.mockClear())

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the people a comment mentions, on PostgreSQL', () => {
  test('a new comment names every person it mentions, once, in the order written', async () => {
    const { team, task, projectId, bob, carol } = await createScene()

    const comment = await post(
      team,
      task.number,
      team.owner,
      `${mention(carol)} ${mention(bob)} ${mention(carol)}`,
    )

    expect(bus.sent(TASK_COMMENT_BUS_EVENT.MENTIONED)).toEqual([
      {
        projectId,
        taskId: task.id,
        commentId: comment.id,
        authorId: team.owner.id,
        editedAt: null,
        userIds: [carol.id, bob.id],
      },
    ])
  })

  test('keeps the guests of this project, drops the rest without an error', async () => {
    const { team, task, bob, guest, otherGuest, stranger } = await createScene()

    const body = [guest, otherGuest, stranger, bob]
      .map(mention)
      .concat(formatMention(UNKNOWN_ID, 'Nobody'))
      .join(' ')

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project().task(task.number).comments(), {
        body,
      })

    expect(response.status).toBe(201)
    expect(mentioned().map(({ userIds }) => userIds)).toEqual([[guest.id, bob.id]])
  })

  test('the author is not named, and a comment without anyone sends nothing', async () => {
    const { team, task, bob } = await createScene()

    await post(team, task.number, bob, `Me: ${mention(bob)}`)
    await post(team, task.number, bob, 'Nobody here')

    expect(mentioned()).toEqual([])
  })

  test('a mention inside code is not one', async () => {
    const { team, task, bob } = await createScene()

    await post(team, task.number, team.owner, `\`${mention(bob)}\``)
    await post(team, task.number, team.owner, `\`\`\`\n${mention(bob)}\n\`\`\``)

    expect(mentioned()).toEqual([])
  })

  test('an edit names only the people the text did not name before', async () => {
    const { team, task, projectId, bob, carol } = await createScene()

    const comment = await post(team, task.number, team.owner, mention(bob))

    bus.emitAsync.mockClear()

    const response = await edit(
      team,
      task.number,
      team.owner,
      comment.id,
      `${mention(bob)} ${mention(carol)}`,
    )

    const { editedAt } = taskCommentResponseSchema.parse(response.body).comment

    expect(bus.sent(TASK_COMMENT_BUS_EVENT.MENTIONED)).toEqual([
      {
        projectId,
        taskId: task.id,
        commentId: comment.id,
        authorId: team.owner.id,
        editedAt,
        userIds: [carol.id],
      },
    ])
  })

  test('an edit that names nobody new sends nothing', async () => {
    const { team, task, bob } = await createScene()

    const comment = await post(team, task.number, team.owner, mention(bob))

    bus.emitAsync.mockClear()

    await edit(team, task.number, team.owner, comment.id, `Again ${mention(bob)}`)
    await edit(team, task.number, team.owner, comment.id, 'Nobody now')

    expect(mentioned()).toEqual([])
  })

  test('a mentioned person watches the task, and the author of the comment does too, as soon as the response arrives', async () => {
    const { team, task, bob, guest } = await createScene()

    await post(team, task.number, team.owner, `${mention(bob)} ${mention(guest)}`)

    for (const user of [team.owner, bob, guest]) {
      expect(await watchRowOf(prisma, task.id, user)).toMatchObject({
        unwatchedAt: null,
      })
    }
  })

  test('a person who unwatched is mentioned and stays unwatched', async () => {
    const { team, task, bob, carol } = await createScene()

    await api
      .as(bob)
      .delete(API_ROUTES.workspace(team.slug).project().task(task.number).watch)

    await post(team, task.number, team.owner, `${mention(bob)} ${mention(carol)}`)

    await expect.poll(() => watchRowOf(prisma, task.id, carol)).not.toBeNull()

    expect(await watchRowOf(prisma, task.id, bob)).toMatchObject({
      unwatchedAt: expect.any(Date),
    })
  })

  test('a person of another workspace gets no watch row from a mention', async () => {
    const { team, task, stranger, bob } = await createScene()

    await post(team, task.number, team.owner, `${mention(stranger)} ${mention(bob)}`)

    await expect.poll(() => watchRowOf(prisma, task.id, bob)).not.toBeNull()

    expect(await watchRowOf(prisma, task.id, stranger)).toBeNull()
  })
})
