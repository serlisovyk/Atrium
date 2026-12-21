import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ERROR_CODE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { columnOf, moveTask, seedColumns } from '@tests/support/domain/move-task'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/move', () => {
  describe('permissions', () => {
    test('lets a guest move a task assigned to them', async () => {
      const { users, project, started } = seedColumns()

      addProjectGuest(project, users[GUEST].id)

      const own = addTask(project, started, users[OWNER].id, {
        assigneeId: users[GUEST].id,
      })

      const response = await moveTask(api, users[GUEST].id, own.number, {
        statusId: started,
        afterId: null,
      })

      expect(response.status).toBe(200)
    })

    test('answers 403 to a guest who moves a task of someone else', async () => {
      const { users, project, started } = seedColumns()

      addProjectGuest(project, users[GUEST].id)

      const response = await moveTask(api, users[GUEST].id, 3, { statusId: started })

      expect(response.status).toBe(403)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('answers 404 to a guest who was not added to the project', async () => {
      const { users, started } = seedColumns()

      const response = await moveTask(api, users[GUEST].id, 3, { statusId: started })

      expect(response.status).toBe(404)
    })

    test('answers 409 on an archived project, before the task is looked up', async () => {
      const { users, project, started } = seedColumns()

      project.archivedAt = new Date()

      const existingResponse = await moveTask(api, users[OWNER].id, 3, {
        statusId: started,
      })
      const missing = await moveTask(api, users[OWNER].id, 99, { statusId: started })

      expect([existingResponse.status, missing.status]).toEqual([409, 409])
      expect(errorCodeOf(existingResponse)).toBe(ERROR_CODE.PROJECT_ARCHIVED)
      expect(columnOf(started)).toEqual([1, 5])
    })
  })

  describe('requests', () => {
    test('answers 404 for a task the project does not have', async () => {
      const { users, started } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 99, {
        statusId: started,
      })

      expect(response.status).toBe(404)
    })

    test('answers 404 for a project of another workspace and a stranger', async () => {
      const { users, started } = seedColumns()

      const outsider = addUser('Olga')

      const otherTeam = addWorkspace('other')

      join(outsider.id, otherTeam.id, OWNER)

      const stranger = await moveTask(api, outsider.id, 3, { statusId: started })
      const unknownKey = await moveTask(
        api,
        users[OWNER].id,
        3,
        { statusId: started },
        'NOPE',
      )

      expect([stranger.status, unknownKey.status]).toEqual([404, 404])
    })

    test('answers 400 to a status of another project', async () => {
      const { teamId, users } = seedColumns()

      const other = addProject(teamId, 'OTH')

      const [otherStatus] = addStatuses(other.id, ['started'])

      const response = await moveTask(api, users[OWNER].id, 3, {
        statusId: otherStatus?.id,
      })

      expect(response.status).toBe(400)
      expect(response.body).toMatchObject({
        error: { details: { statusId: 'INVALID' } },
      })
    })

    test.each([
      ['no status', {}],
      ['a status that is not an id', { statusId: 'done' }],
      ['a neighbour that is not an id', { statusId: UNKNOWN_ID, beforeId: 'WEB-1' }],
    ])('answers 400 for %s', async (_label, body) => {
      const { users } = seedColumns()

      const response = await moveTask(api, users[OWNER].id, 3, body)

      expect(response.status).toBe(400)
    })

    test('answers 400 for a number that is not a positive integer', async () => {
      const { users, started } = seedColumns()

      const response = await api
        .as(users[OWNER].id)
        .post(`${API_ROUTES.workspace().project().tasks()}/zero/move`, {
          statusId: started,
        })

      expect(response.status).toBe(400)
    })

    test('answers 401 without a token', async () => {
      const { started } = seedColumns()

      const response = await api.anonymous.post(
        API_ROUTES.workspace().project().task(3).move,
        { statusId: started },
      )

      expect(response.status).toBe(401)
    })
  })
})
