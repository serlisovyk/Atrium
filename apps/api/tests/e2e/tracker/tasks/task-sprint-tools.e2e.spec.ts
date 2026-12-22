import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createTaskToolCaller,
  seedNamedBoard,
  taskToolInput,
} from '@tests/support/domain/task-tools'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { textOf } from '@tests/support/http/mcp-client'
import { addProject } from '@tests/support/seed/projects'
import { addSprint } from '@tests/support/seed/sprints'
import { addTask } from '@tests/support/seed/tasks'

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createTaskToolCaller>

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  callTool = createTaskToolCaller(app, api)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

const CREATE_INPUT = { slug: TEAM_SLUG, key: PROJECT_KEY, title: 'Plan' }

function seedSprintBoard() {
  const board = seedNamedBoard()

  board.project.sprintsEnabled = true

  const finished = addSprint(board.project, { name: 'Alpha', state: 'completed' })
  const running = addSprint(board.project, { name: 'Beta', state: 'active' })
  const planned = addSprint(board.project, { name: 'Gamma' })

  addSprint(addProject(board.teamId, 'OPS', { sprintsEnabled: true }), {
    name: 'Elsewhere',
  })

  return { ...board, finished, running, planned }
}

function sprintIdOf(result: Awaited<ReturnType<typeof callTool>>) {
  return taskResponseSchema.parse(JSON.parse(textOf(result))).task.sprintId
}

describe('MCP sprint of a task', () => {
  test('create-task takes a sprint by name in any letter case', async () => {
    const { users, planned } = seedSprintBoard()

    const result = await callTool(users.member.id, 'create-task', {
      ...CREATE_INPUT,
      sprint: ' gamma ',
    })

    expect(sprintIdOf(result)).toBe(planned.id)
  })

  test.each(['active', 'Active'])(
    'create-task takes the running sprint as %s',
    async (sprint) => {
      const { users, project, running } = seedSprintBoard()

      addSprint(project, { name: 'active' })

      const result = await callTool(users.owner.id, 'create-task', {
        ...CREATE_INPUT,
        sprint,
      })

      expect(sprintIdOf(result)).toBe(running.id)
    },
  )

  test('takes the open sprint when a finished one has the same name', async () => {
    const { users, project } = seedSprintBoard()

    const second = addSprint(project, { name: 'Alpha' })

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      sprint: 'Alpha',
    })

    expect(sprintIdOf(result)).toBe(second.id)
  })

  test.each([
    ['an unknown name', 'Delta', 'The project has no sprint named "Delta"'],
    [
      'a sprint of another project',
      'Elsewhere',
      'The project has no sprint named "Elsewhere"',
    ],
    ['a finished sprint', 'alpha', 'The sprint "alpha" is finished'],
    ['a shared name', 'gamma', 'Several sprints of the project are named "gamma"'],
  ])('with %s creates nothing', async (_label, sprint, message) => {
    const { users, project } = seedSprintBoard()

    addSprint(project, { name: 'Gamma' })

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      sprint,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toContain(message)
    expect(db.tasks).toEqual([])
  })

  test('with active and no running sprint is a tool error', async () => {
    const { users, running } = seedSprintBoard()

    running.state = 'completed'

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      sprint: 'active',
    })

    expect(textOf(result)).toContain('The project has no running sprint')
    expect(db.tasks).toEqual([])
  })

  test('with sprints switched off answers as REST', async () => {
    const { users, project } = seedSprintBoard()

    project.sprintsEnabled = false

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      sprint: 'Gamma',
    })

    expect(textOf(result)).toBe('Sprints are switched off in this project')
    expect(db.tasks).toEqual([])
  })

  test('create-task puts a subtask into the sprint of its parent', async () => {
    const { users, project, todo, running } = seedSprintBoard()

    addTask(project, todo.id, users.owner.id, { sprintId: running.id })

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      parent: 'WEB-1',
    })

    expect(sprintIdOf(result)).toBe(running.id)
  })

  test('refuses a sprint for a subtask as REST does', async () => {
    const { users, project, todo, planned } = seedSprintBoard()

    const parent = addTask(project, todo.id, users.owner.id)

    addTask(project, todo.id, users.owner.id, { parentId: parent.id })

    const rest = await api
      .as(users.owner.id)
      .patch(API_ROUTES.workspace().project().tasks(2), { sprintId: planned.id })

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(2),
      sprint: 'Gamma',
    })

    expect(result.isError).toBe(true)
    expect(rest.body).toMatchObject({ error: { message: textOf(result) } })
  })

  test('refuses to take a subtask out of its sprint as REST does', async () => {
    const { users, project, todo, planned } = seedSprintBoard()

    const parent = addTask(project, todo.id, users.owner.id, {
      sprintId: planned.id,
    })
    const subtask = addTask(project, todo.id, users.owner.id, {
      parentId: parent.id,
      sprintId: planned.id,
    })

    const rest = await api
      .as(users.owner.id)
      .patch(API_ROUTES.workspace().project().tasks(2), { sprintId: null })

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(2),
      sprint: null,
    })

    expect(result.isError).toBe(true)
    expect(rest.body).toMatchObject({
      error: { code: 'NOT_FOR_SUBTASK', message: textOf(result) },
    })
    expect(subtask.sprintId).toBe(planned.id)
  })

  test('update-task moves a task and its subtasks to a sprint and out', async () => {
    const { users, project, todo, planned } = seedSprintBoard()

    const parent = addTask(project, todo.id, users.owner.id)
    const subtask = addTask(project, todo.id, users.owner.id, {
      parentId: parent.id,
    })

    const moved = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      sprint: 'Gamma',
    })

    expect(sprintIdOf(moved)).toBe(planned.id)
    expect(subtask.sprintId).toBe(planned.id)

    const removed = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      sprint: null,
    })

    expect(sprintIdOf(removed)).toBeNull()
    expect(subtask.sprintId).toBeNull()
  })

  test('update-task with active and no running sprint changes nothing', async () => {
    const { users, project, todo, running } = seedSprintBoard()

    running.state = 'completed'

    const task = addTask(project, todo.id, users.owner.id)

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      title: 'Renamed',
      sprint: 'active',
    })

    expect(textOf(result)).toContain('no running sprint')
    expect(task.title).toBe('Task 1')
  })
})
