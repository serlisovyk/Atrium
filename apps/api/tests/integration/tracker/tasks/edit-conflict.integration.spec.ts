import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { errorResponseSchema, taskResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@edit-conflict-integration.test'

const PARALLEL_WRITES = 6

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function patchTask(session: Session, team: Pick<Team, 'slug'>, body: object) {
  return api
    .as(session)
    .patch(API_ROUTES.workspace(team.slug).project().tasks(1), body)
}

async function seedTask() {
  const team = await createTeam()

  await createProject(api, team, PROJECT_KEY, { name: 'Website' })

  const created = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project().tasks(), { title: 'Plan' })

  return { team, task: taskResponseSchema.parse(created.body).task }
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the version of a task on PostgreSQL', () => {
  test('of many writes that name the same version exactly one wins', async () => {
    const { team, task } = await seedTask()

    const responses = await Promise.all(
      Array.from({ length: PARALLEL_WRITES }, (_, index) =>
        patchTask(team.owner, team, {
          description: `Text ${index}`,
          expectedUpdatedAt: task.updatedAt,
        }),
      ),
    )

    const statuses = responses.map(({ status }) => status)

    const winners = responses.filter(({ status }) => status === 200)

    const [winner] = winners

    const taskRow = await prisma.db.task.findFirst({
      where: { id: task.id },
      select: { description: true },
    })

    expect(winners).toHaveLength(1)
    expect(statuses.filter((status) => status === 409)).toHaveLength(
      PARALLEL_WRITES - 1,
    )
    expect(taskRow?.description).toBe(
      taskResponseSchema.parse(winner?.body).task.description,
    )
  })

  test('the version of the answer is accepted by the next write, to the millisecond', async () => {
    const { team, task } = await seedTask()

    const first = await patchTask(team.owner, team, {
      title: 'First',
      expectedUpdatedAt: task.updatedAt,
    })

    const { updatedAt } = taskResponseSchema.parse(first.body).task

    const second = await patchTask(team.owner, team, {
      title: 'Second',
      expectedUpdatedAt: updatedAt,
    })

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(updatedAt).not.toBe(task.updatedAt)
  })

  test('a stale version gets the current task and leaves the row as it was', async () => {
    const { team, task } = await seedTask()

    await patchTask(team.owner, team, { title: 'Theirs' })

    const response = await patchTask(team.owner, team, {
      title: 'Mine',
      expectedUpdatedAt: task.updatedAt,
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(409)
    expect(error.code).toBe('TASK_EDIT_CONFLICT')
    expect(error.details).toEqual({
      task: expect.objectContaining({ id: task.id, title: 'Theirs' }),
    })
  })
})
