import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@account-schema-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the schema of a deleted account on PostgreSQL', () => {
  test('keeps a task and drops its creator with the row of the user', async () => {
    const team = await createTeam()
    const member = await addMember(team, 'member')

    await createProject(api, team)

    const task = await createTask(api, team, member)

    await prisma.db.user.delete({ where: { id: member.id } })

    const kept = await prisma.db.task.findUnique({ where: { id: task.id } })

    expect(kept?.creatorId).toBeNull()
  })

  test('takes the audit event of a deleted account', async () => {
    const team = await createTeam()

    const event = await prisma.db.auditEvent.create({
      data: {
        type: AUDIT_EVENT_TYPE.ACCOUNT_DELETED,
        actorId: team.owner.id,
        targetId: team.owner.id,
      },
    })

    expect(event.type).toBe('account_deleted')
  })
})
