import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { watchRowOf } from '@tests/support/domain/watchers'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  createTask,
  taskPath,
} from '@tests/support/integration/tracker'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-watchers-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  await createProject(server, team)

  const task = await createTask(server, team, team.owner)

  return { team, task }
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('PUT and DELETE .../watch, on PostgreSQL', () => {
  test('watches a task, answers 204 again for a repeat and keeps one row', async () => {
    const { team, task } = await createScene()

    const bob = await addMember(team, MEMBER)

    const url = taskPath(team, task.number, '/watch')

    expect((await callAs(server, 'put', bob, url)).status).toBe(204)
    expect((await callAs(server, 'put', bob, url)).status).toBe(204)

    expect(await watchRowOf(prisma, task.id, bob)).toMatchObject({
      unwatchedAt: null,
    })
    expect(
      await prisma.db.taskWatcher.count({
        where: { taskId: task.id, userId: bob.id },
      }),
    ).toBe(1)
  })

  test('unwatches by marking the row, and a repeat leaves the first time', async () => {
    const { team, task } = await createScene()

    const bob = await addMember(team, MEMBER)

    const url = taskPath(team, task.number, '/watch')

    await callAs(server, 'put', bob, url)

    expect((await callAs(server, 'delete', bob, url)).status).toBe(204)

    const first = await watchRowOf(prisma, task.id, bob)

    expect(first?.unwatchedAt).toBeInstanceOf(Date)

    expect((await callAs(server, 'delete', bob, url)).status).toBe(204)
    expect((await watchRowOf(prisma, task.id, bob))?.unwatchedAt).toEqual(
      first?.unwatchedAt,
    )
  })

  test('remembers an unwatch of a task that was never watched', async () => {
    const { team, task } = await createScene()

    const bob = await addMember(team, MEMBER)

    const response = await callAs(
      server,
      'delete',
      bob,
      taskPath(team, task.number, '/watch'),
    )

    expect(response.status).toBe(204)
    expect((await watchRowOf(prisma, task.id, bob))?.unwatchedAt).toBeInstanceOf(
      Date,
    )
  })

  test('watches again after an unwatch', async () => {
    const { team, task } = await createScene()

    const bob = await addMember(team, MEMBER)

    const url = taskPath(team, task.number, '/watch')

    await callAs(server, 'put', bob, url)
    await callAs(server, 'delete', bob, url)

    expect((await callAs(server, 'put', bob, url)).status).toBe(204)
    expect(await watchRowOf(prisma, task.id, bob)).toMatchObject({
      unwatchedAt: null,
    })
  })

  test('touches only the row of the caller', async () => {
    const { team, task } = await createScene()

    const bob = await addMember(team, MEMBER)

    const carol = await addMember(team, MEMBER)

    const url = taskPath(team, task.number, '/watch')

    await callAs(server, 'put', carol, url)
    await callAs(server, 'put', bob, url)
    await callAs(server, 'delete', bob, url)

    expect(await watchRowOf(prisma, task.id, carol)).toMatchObject({
      unwatchedAt: null,
    })
  })

  test('lets a guest watch a task of their project', async () => {
    const { team, task } = await createScene()

    const guest = await addMember(team, GUEST)

    await addGuest(server, team, guest)

    const response = await callAs(
      server,
      'put',
      guest,
      taskPath(team, task.number, '/watch'),
    )

    expect(response.status).toBe(204)
    expect(await watchRowOf(prisma, task.id, guest)).not.toBeNull()
  })

  test('answers 404 to a guest of another project and writes nothing', async () => {
    const { team, task } = await createScene()

    await createProject(server, team, 'OPS')

    const guest = await addMember(team, GUEST)

    await addGuest(server, team, guest, 'OPS')

    for (const method of ['put', 'delete'] as const) {
      const response = await callAs(
        server,
        method,
        guest,
        taskPath(team, task.number, '/watch'),
      )

      expect(response.status).toBe(404)
    }

    expect(await watchRowOf(prisma, task.id, guest)).toBeNull()
  })

  test('answers 404 to a person outside the workspace, for both methods', async () => {
    const { team, task } = await createScene()

    const stranger = (await createScene()).team.owner

    for (const method of ['put', 'delete'] as const) {
      const response = await callAs(
        server,
        method,
        stranger,
        taskPath(team, task.number, '/watch'),
      )

      expect(response.status).toBe(404)
    }

    expect(await watchRowOf(prisma, task.id, stranger)).toBeNull()
  })

  test('answers 404 for a missing task, a missing project and a task in the trash', async () => {
    const { team, task } = await createScene()

    await prisma.db.task.update({
      where: { id: task.id },
      data: { deletedAt: new Date() },
    })

    for (const url of [
      taskPath(team, 999, '/watch'),
      taskPath(team, 1, '/watch', 'NOPE'),
      taskPath(team, task.number, '/watch'),
    ]) {
      expect((await callAs(server, 'put', team.owner, url)).status).toBe(404)
      expect((await callAs(server, 'delete', team.owner, url)).status).toBe(404)
    }
  })

  test('answers 400 to a malformed task number', async () => {
    const { team } = await createScene()

    const response = await callAs(
      server,
      'put',
      team.owner,
      taskPath(team, 1, '/watch').replace('/tasks/1/', '/tasks/abc/'),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    const { team, task } = await createScene()

    const url = taskPath(team, task.number, '/watch')

    expect((await request(server).put(url)).status).toBe(401)
    expect((await request(server).delete(url)).status).toBe(401)
  })

  test('removes the rows with the task', async () => {
    const { team, task } = await createScene()

    await callAs(server, 'put', team.owner, taskPath(team, task.number, '/watch'))
    await prisma.db.task.delete({ where: { id: task.id } })

    expect(await prisma.db.taskWatcher.count({ where: { taskId: task.id } })).toBe(0)
  })
})
