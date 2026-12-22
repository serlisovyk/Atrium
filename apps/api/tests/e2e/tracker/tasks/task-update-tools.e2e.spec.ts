import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import {
  createTaskToolCaller,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
  taskToolInput,
} from '@tests/support/domain/task-tools'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createTaskToolCaller>

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  callTool = createTaskToolCaller(app, api)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

const VERSION = '2026-12-20T10:00:00.000Z'

function seedTask() {
  const board = seedNamedBoard()

  const task = addTask(board.project, board.todo.id, board.users.owner.id, {
    title: 'Plan',
    description: 'Old',
    assigneeId: board.users.member.id,
    dueDate: new Date('2026-12-25'),
    estimateMinutes: 60,
    updatedAt: new Date(VERSION),
  })

  return { ...board, task }
}

describe('MCP tool update-task', () => {
  test('is listed without a hint', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'update-task')

    expect(tool).toBeDefined()
    expect(tool?.annotations?.destructiveHint).toBeUndefined()

    await client.close()
  })

  test('changes the sent fields and keeps the rest', async () => {
    const { users, task } = seedTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      title: 'Plan the release',
      estimateMinutes: 120,
    })

    const body = taskResponseSchema.parse(JSON.parse(textOf(result)))

    expect(body.task).toMatchObject({
      title: 'Plan the release',
      estimateMinutes: 120,
      description: 'Old',
      assigneeId: users.member.id,
      dueDate: '2026-12-25',
    })
    expect(taskEventsOf(task.id).map(({ type }) => type)).toEqual(
      expect.arrayContaining(['title_changed', 'estimate_changed']),
    )
  })

  test('clears the assignee, the date and the estimate with null', async () => {
    const { users, task } = seedTask()

    await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      assignee: null,
      dueDate: null,
      estimateMinutes: null,
    })

    expect(task).toMatchObject({
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
    })
  })

  test('gives a task a parent by key and takes it away', async () => {
    const { users, project, todo } = seedTask()

    const child = addTask(project, todo.id, users.owner.id)
    const input = taskToolInput(2)

    await callTool(users.owner.id, 'update-task', { ...input, parent: 'web-1' })

    const parentId = child.parentId

    await callTool(users.owner.id, 'update-task', { ...input, parent: null })

    expect(parentId).not.toBeNull()
    expect(child.parentId).toBeNull()
  })

  test('changes the description with the version that was read', async () => {
    const { users, task } = seedTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      description: 'New',
      expectedUpdatedAt: VERSION,
    })

    expect(result.isError).toBeFalsy()
    expect(task.description).toBe('New')
  })

  test('refuses a description without the version and says how to get it', async () => {
    const { users, task } = seedTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      description: 'New',
    })

    expect(textOf(result)).toContain('get-task')
    expect(task.description).toBe('Old')
  })

  test('refuses a stale version and says to read the task again', async () => {
    const { users, task } = seedTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      description: 'New',
      expectedUpdatedAt: '2026-12-19T10:00:00.000Z',
    })

    expect(textOf(result)).toContain('read the task again')
    expect(task.description).toBe('Old')
  })

  test.each([
    ['nothing to change', {}, 'at least one field'],
    ['only a version', { expectedUpdatedAt: VERSION }, 'at least one field'],
    ['an unknown email', { assignee: 'nobody@atrium.test' }, 'Member not found'],
    ['a parent of another project', { parent: 'OPS-1' }, 'same project'],
    ['itself as the parent', { parent: 'WEB-1' }, 'parent'],
  ])('with %s is a tool error', async (_label, input, message) => {
    const { users, task } = seedTask()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      ...input,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toContain(message)
    expect(task.title).toBe('Plan')
    expect(task.parentId).toBeNull()
  })

  test.each([
    ['an unknown task', 'owner', 'Task not found', 99],
    ['a guest of the project', 'guest', 'may not do this', 1],
  ] as const)('of %s is a tool error', async (_label, role, message, number) => {
    const { users, project, task } = seedTask()

    addProjectGuest(project, users.guest.id)
    task.assigneeId = users.guest.id

    const result = await callTool(users[role].id, 'update-task', {
      ...taskToolInput(number),
      title: 'Other',
    })

    expect(textOf(result)).toContain(message)
    expect(task.title).toBe('Plan')
  })

  test('hides a project and needs tasks:write', async () => {
    const { teamId, users, task } = seedTask()

    const stranger = seedTeam('other').users.owner
    const input = { ...taskToolInput(1), title: 'Other' }

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const hidden = await callTool(users.guest.id, 'update-task', input)
    const outside = await callTool(stranger.id, 'update-task', input)

    expect(textOf(hidden)).toBe('Project not found')
    expect(textOf(outside)).toBe('Workspace not found')
    await expect(
      callTool(users.owner.id, 'update-task', input, ['tasks:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
    expect(task.title).toBe('Plan')
  })

  test('in an archived project is a tool error', async () => {
    const { users, project, task } = seedTask()

    project.archivedAt = new Date()

    const result = await callTool(users.owner.id, 'update-task', {
      ...taskToolInput(1),
      title: 'Other',
    })

    expect(textOf(result)).toMatch(/archived/)
    expect(task.title).toBe('Plan')
  })
})
