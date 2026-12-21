import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ERROR_CODE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { columnOf, moveTask, seedColumns } from '@tests/support/domain/move-task'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'
import { addWorkspace } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/move', () => {
  describe('neighbours', () => {
    test('answers 422 for a neighbour of another project', async () => {
      const { teamId, users, started } = seedColumns()

      const other = addProject(teamId, 'OTH')

      const [otherStatus] = addStatuses(other.id, ['started'])

      const foreign = addTask(other, otherStatus?.id ?? '', users[OWNER].id)

      const above = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: foreign.id,
      })

      const below = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        afterId: foreign.id,
      })

      expect([above.status, below.status]).toEqual([422, 422])
      expect(errorCodeOf(above)).toBe(ERROR_CODE.INVALID_NEIGHBOUR)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('answers 422 for a neighbour of another workspace', async () => {
      const { users, started } = seedColumns()

      const otherTeam = addWorkspace('other')

      const project = addProject(otherTeam.id, 'OTH')

      const [status] = addStatuses(project.id, ['started'])

      const foreign = addTask(project, status?.id ?? '', users[OWNER].id)

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: foreign.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 for a neighbour that does not exist', async () => {
      const { users, started } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: UNKNOWN_ID,
      })

      expect(response.status).toBe(422)
      expect(errorCodeOf(response)).toBe(ERROR_CODE.INVALID_NEIGHBOUR)
    })

    test('answers 422 for a neighbour in another column', async () => {
      const { users, started, web2 } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: web2.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 when the card is its own neighbour', async () => {
      const { users, unstarted, web3 } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: unstarted,
        beforeId: web3.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 when the card above stands below the card below', async () => {
      const { users, started, web1, web5 } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: web5.id,
        afterId: web1.id,
      })

      expect(response.status).toBe(422)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('writes nothing when a neighbour is refused', async () => {
      const { users, started, web2, web3 } = seedColumns()

      await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: web2.id,
      })

      expect(web3.statusId).not.toBe(started)
      expect(taskEventsOf(web3.id)).toEqual([])
    })
  })

  describe('ranks', () => {
    test('renumbers a column whose neighbours share a rank and still places the card', async () => {
      const { users, project, backlog } = seedColumns()

      const creatorId = users[OWNER].id

      const first = addTask(project, backlog, creatorId, { rank: 'V' })
      const second = addTask(project, backlog, creatorId, { rank: 'V' })

      addTask(project, backlog, creatorId, { rank: 'k' })

      const [above, below] = [first, second].toSorted((one, two) =>
        one.id.localeCompare(two.id),
      )

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: backlog,
        beforeId: above?.id,
        afterId: below?.id,
      })

      const ranks = db.tasks
        .filter(({ statusId }) => statusId === backlog)
        .map(({ rank }) => rank)

      expect(response.status).toBe(200)
      expect(new Set(ranks).size).toBe(ranks.length)
      expect(columnOf(backlog).indexOf(3)).toBe(
        columnOf(backlog).indexOf(above?.number ?? 0) + 1,
      )
    })

    test('gives the same slot to two cards moved one after the other two different ranks', async () => {
      const { users, started, web1, web5 } = seedColumns()

      await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
        beforeId: web1.id,
        afterId: web5.id,
      })

      await moveTask(api, users[OWNER].id, 4, {
        statusId: started,
        beforeId: web1.id,
        afterId: web5.id,
      })

      const ranks = db.tasks
        .filter(({ statusId }) => statusId === started)
        .map(({ rank }) => rank)

      expect(new Set(ranks).size).toBe(4)
      expect(columnOf(started)).toEqual([1, 4, 3, 5])
    })
  })
})
