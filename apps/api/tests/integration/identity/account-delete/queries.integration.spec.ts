import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import {
  addMembership,
  deleteAccount,
  registerAccount,
} from '@tests/support/integration/account-deletion'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import { createProject, createTask } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@account-delete-queries-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { uniqueEmail, createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  queries = await startQueryCounter()
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

async function countDeletion(taskCount: number) {
  const team = await createTeam()
  const account = await registerAccount(api, uniqueEmail())

  await addMembership(prisma, team, account.id)
  await createProject(api, team)

  for (let index = 0; index < taskCount; index += 1) {
    await createTask(api, team, account, { assigneeId: account.id })
  }

  queries.reset()

  const response = await deleteAccount(api, account)

  expect(response.status).toBe(204)

  return queries.count()
}

describe('the queries of an account deletion', () => {
  test('do not grow with the tasks of the person', async () => {
    const small = await countDeletion(1)
    const large = await countDeletion(6)

    expect([small, large]).toEqual([26, 26])
  })
})
