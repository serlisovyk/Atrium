import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addStatuses } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/sprints/:id/complete, subtasks', () => {
  test.each(['a planned sprint', 'the backlog'])(
    'takes a subtask outside the sprint to %s with its parent',
    async (place) => {
      const { users, project } = seedSprintProject()

      const [todo] = addStatuses(project.id, ['unstarted'])

      const statusId = todo?.id ?? ''

      const sprint = addSprint(project, { state: 'active' })

      const moveTo = place === 'the backlog' ? null : addSprint(project).id

      const parent = addTask(project, statusId, users[OWNER].id, {
        sprintId: sprint.id,
      })

      const stray = addTask(project, statusId, users[OWNER].id, {
        parentId: parent.id,
        sprintId: moveTo === null ? addSprint(project).id : null,
      })

      const before = stray.sprintId

      const response = await api
        .as(users[OWNER].id)
        .post(API_ROUTES.workspace().project().sprintComplete(sprint.id), {
          moveTo,
        })

      expect(response.status).toBe(200)
      expect(stray.sprintId).toBe(moveTo)
      expect(taskEventsOf(stray.id)).toEqual([
        {
          type: 'sprint_changed',
          actorId: users[OWNER].id,
          before: { sprintId: before },
          after: { sprintId: moveTo },
        },
      ])
    },
  )
})
