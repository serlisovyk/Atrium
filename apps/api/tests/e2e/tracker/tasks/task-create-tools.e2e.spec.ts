import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { SOCKET_EVENT, taskResponseSchema } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createTaskToolCaller,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
} from '@tests/support/domain/task-tools'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
import { addTask, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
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

afterEach(() => vi.restoreAllMocks())

const CREATE_INPUT = { slug: TEAM_SLUG, key: PROJECT_KEY, title: 'Plan' }

function createdTaskOf(result: Awaited<ReturnType<typeof callTool>>) {
  return taskResponseSchema.parse(JSON.parse(textOf(result))).task
}

describe('MCP tool create-task', () => {
  test('is listed as additive', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'create-task')

    expect(tool?.annotations).toEqual({ destructiveHint: false })

    await client.close()
  })

  test('creates a task in the default status with an estimate and a date', async () => {
    const { users, todo } = seedNamedBoard()

    const result = await callTool(users.member.id, 'create-task', {
      ...CREATE_INPUT,
      estimateMinutes: 120,
      dueDate: '2026-12-25',
    })

    expect(createdTaskOf(result)).toMatchObject({
      key: 'WEB-1',
      statusId: todo.id,
      estimateMinutes: 120,
      dueDate: '2026-12-25',
      description: '',
      priority: 'none',
      assigneeId: null,
      parentId: null,
      sprintId: null,
    })
  })

  test('takes the status by name, the assignee by email and the parent by key', async () => {
    const { users, project, todo, review } = seedNamedBoard()

    const parent = addTask(project, todo.id, users.owner.id)

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      status: 'in review',
      assignee: users.member.email,
      parent: 'web-1',
      description: 'Details',
      priority: 'high',
    })

    expect(createdTaskOf(result)).toMatchObject({
      statusId: review.id,
      assigneeId: users.member.id,
      parentKey: 'WEB-1',
      parentId: parent.id,
      description: 'Details',
      priority: 'high',
    })
  })

  test('writes the history and sends the event as REST does', async () => {
    const { users } = seedNamedBoard()

    const publish = vi.spyOn(app.get(RealtimeService), 'publishToProject')

    await api
      .as(users.owner.id)
      .post(API_ROUTES.workspace().project().tasks(), { title: 'Plan' })

    const result = await callTool(users.owner.id, 'create-task', CREATE_INPUT)

    const task = createdTaskOf(result)

    const [restCall, mcpCall] = publish.mock.calls

    expect(mcpCall?.[1]).toBe(SOCKET_EVENT.TASK_CREATED)
    expect(mcpCall?.[1]).toBe(restCall?.[1])
    expect(mcpCall?.[2]).toMatchObject({ task: { id: task.id, key: 'WEB-2' } })
    expect(taskEventsOf(task.id)).toEqual([
      { type: 'created', actorId: users.owner.id, before: null, after: null },
    ])
  })

  test.each([
    ['an unknown status', { status: 'QA' }, 'The project has no status named "QA"'],
    ['an unknown email', { assignee: 'nobody@atrium.test' }, 'Member not found'],
    ['an unknown parent', { parent: 'WEB-99' }, 'Task not found'],
    ['a parent of another project', { parent: 'OPS-1' }, 'same project'],
    ['a wrong parent', { parent: 'WEB' }, 'such as WEB-12'],
    ['an estimate that is no step', { estimateMinutes: 20 }, 'estimateMinutes'],
    ['an empty title', { title: ' ' }, 'title'],
  ])('with %s is a tool error', async (_label, input, message) => {
    const { users } = seedNamedBoard()

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      ...input,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toContain(message)
    expect(db.tasks).toEqual([])
  })

  test('with an ambiguous status is a tool error', async () => {
    const { users, project } = seedNamedBoard()

    addStatus(project.id, 'd', { name: 'done', category: 'done' })

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      status: 'Done',
    })

    expect(textOf(result)).toContain('Several statuses')
    expect(db.tasks).toEqual([])
  })

  test('does not take an assignee from outside the workspace', async () => {
    const { users } = seedNamedBoard()

    const outsider = addUser('Zed')

    const result = await callTool(users.owner.id, 'create-task', {
      ...CREATE_INPUT,
      assignee: outsider.email,
    })

    expect(textOf(result)).toBe('Member not found')
  })

  test('in an archived project is a tool error', async () => {
    const { users, project } = seedNamedBoard()

    project.archivedAt = new Date()

    const result = await callTool(users.owner.id, 'create-task', CREATE_INPUT)

    expect(textOf(result)).toMatch(/archived/)
    expect(db.tasks).toEqual([])
  })

  test('refuses a guest, a stranger and a token without tasks:write', async () => {
    const { teamId, users } = seedNamedBoard()

    const stranger = seedTeam('other').users.owner

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const guest = await callTool(users.guest.id, 'create-task', CREATE_INPUT)
    const outside = await callTool(stranger.id, 'create-task', CREATE_INPUT)

    expect(textOf(guest)).toBe('Your role does not allow this')
    expect(textOf(outside)).toBe('Workspace not found')
    await expect(
      callTool(users.owner.id, 'create-task', CREATE_INPUT, ['tasks:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
    expect(db.tasks).toEqual([])
  })
})
