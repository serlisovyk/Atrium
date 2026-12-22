import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createTaskToolCaller,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
  taskToolInput,
} from '@tests/support/domain/task-tools'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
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

function seedLabelledBoard() {
  const board = seedNamedBoard()

  const ui = addLabel(board.project.id, 'UI')
  const bug = addLabel(board.project.id, 'Bug')

  addLabel(addProject(board.teamId, 'OPS').id, 'Elsewhere')

  return { ...board, ui, bug }
}

function seedLabelledTask() {
  const board = seedLabelledBoard()

  const task = addTask(board.project, board.todo.id, board.users.owner.id)

  db.taskLabels.push({ taskId: task.id, labelId: board.ui.id })

  return { ...board, task }
}

function labelIdsOf(result: Awaited<ReturnType<typeof callTool>>) {
  const { task } = taskResponseSchema.parse(JSON.parse(textOf(result)))

  return task.labelIds.toSorted()
}

function storedLabelIds() {
  return db.taskLabels.map(({ labelId }) => labelId).toSorted()
}

describe('MCP labels of a task', () => {
  test('says in the description of update-task that the list replaces', async () => {
    const { users } = seedNamedBoard()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'update-task')

    expect(tool?.description).toContain('labels replaces')

    await client.close()
  })

  test('create-task takes labels by name in any letter case, once each', async () => {
    const { users, ui, bug } = seedLabelledBoard()

    const result = await callTool(users.member.id, 'create-task', {
      ...CREATE_INPUT,
      labels: ['ui', ' BUG ', 'UI'],
    })

    expect(labelIdsOf(result)).toEqual([ui.id, bug.id].toSorted())
    expect(storedLabelIds()).toEqual([ui.id, bug.id].toSorted())
  })

  test('update-task replaces the labels', async () => {
    const { users, bug } = seedLabelledTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      labels: ['bug'],
    })

    expect(labelIdsOf(result)).toEqual([bug.id])
    expect(storedLabelIds()).toEqual([bug.id])
  })

  test('update-task with an empty list clears the labels', async () => {
    const { users } = seedLabelledTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      labels: [],
    })

    expect(labelIdsOf(result)).toEqual([])
    expect(storedLabelIds()).toEqual([])
  })

  test('update-task without labels keeps them', async () => {
    const { users, ui } = seedLabelledTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      title: 'Renamed',
    })

    expect(labelIdsOf(result)).toEqual([ui.id])
  })

  test.each([
    ['QA', ['UI', 'QA']],
    ['Elsewhere', ['Elsewhere']],
  ])('creates nothing with the unknown label %s', async (name, labels) => {
    const { users } = seedLabelledBoard()

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      labels,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe(`The project has no label named "${name}"`)
    expect(db.tasks).toEqual([])
  })

  test('update-task with an unknown label changes nothing', async () => {
    const { users, ui, task } = seedLabelledTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      title: 'Renamed',
      labels: ['QA'],
    })

    expect(textOf(result)).toBe('The project has no label named "QA"')
    expect(storedLabelIds()).toEqual([ui.id])
    expect(task.title).toBe('Task 1')
  })

  test('refuses a guest to change the labels', async () => {
    const { users, project, ui } = seedLabelledTask()

    addProjectGuest(project, users.guest.id)

    const result = await callTool(users.guest.id, 'update-task', {
      ...taskToolInput(1),
      labels: [],
    })

    expect(result.isError).toBe(true)
    expect(storedLabelIds()).toEqual([ui.id])
  })
})
