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
import {
  createTaskToolCaller,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
  taskToolInput,
} from '@tests/support/domain/task-tools'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest, addStatus } from '@tests/support/seed/projects'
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

afterEach(() => vi.restoreAllMocks())

function seedColumns() {
  const board = seedNamedBoard()
  const { project, todo, review, users } = board

  const moved = addTask(project, todo.id, users.owner.id)
  const upper = addTask(project, review.id, users.owner.id)
  const lower = addTask(project, review.id, users.owner.id)

  return { ...board, moved, upper, lower }
}

function columnOf(statusId: string) {
  return db.tasks
    .filter((task) => task.statusId === statusId && task.deletedAt === null)
    .toSorted((first, second) => (first.rank < second.rank ? -1 : 1))
    .map(({ number }) => number)
}

const MOVE_INPUT = { ...taskToolInput(1), status: 'in review' }

describe('MCP tools that move and delete tasks', () => {
  test('are listed with their hints', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [name, annotations]),
    )

    expect(Object.keys(hints)).toEqual(
      expect.arrayContaining(['move-task', 'delete-task']),
    )
    expect(hints['move-task']?.destructiveHint).toBeUndefined()
    expect(hints['delete-task']).toEqual({ destructiveHint: true })

    await client.close()
  })

  test('move-task moves to the end of the column named by status', async () => {
    const { users, review, moved } = seedColumns()

    const result = await callTool(users.owner.id, 'move-task', MOVE_INPUT)

    const body = taskResponseSchema.parse(JSON.parse(textOf(result)))

    expect(body.task.statusId).toBe(review.id)
    expect(columnOf(review.id)).toEqual([2, 3, 1])
    expect(taskEventsOf(moved.id).map(({ type }) => type)).toEqual([
      'status_changed',
    ])
  })

  test.each([
    ['after a neighbour', { after: 'WEB-2' }, [2, 1, 3]],
    ['before a neighbour', { before: 'web-2' }, [1, 2, 3]],
    ['between two', { after: 'WEB-2', before: 'WEB-3' }, [2, 1, 3]],
  ])('move-task puts the task %s', async (_label, place, expected) => {
    const { users, review } = seedColumns()

    await callTool(users.owner.id, 'move-task', { ...MOVE_INPUT, ...place })

    expect(columnOf(review.id)).toEqual(expected)
  })

  test('move-task sends the event of a move', async () => {
    const { users, project } = seedColumns()

    const publish = vi.spyOn(app.get(RealtimeService), 'publishToProject')

    await callTool(users.owner.id, 'move-task', MOVE_INPUT)

    expect(publish).toHaveBeenCalledWith(
      project.id,
      SOCKET_EVENT.TASK_MOVED,
      expect.objectContaining({
        task: expect.objectContaining({ key: 'WEB-1' }),
      }),
    )
  })

  test.each([
    ['an unknown status', { status: 'QA' }, 'The project has no status named "QA"'],
    ['an unknown neighbour', { after: 'WEB-99' }, 'Task not found'],
    ['a neighbour of another project', { before: 'OPS-1' }, 'same project'],
    ['a neighbour outside the column', { after: 'WEB-1' }, 'neighbour'],
    ['a wrong task', { task: 'WEB' }, 'such as WEB-12'],
    ['an unknown task', { task: 'WEB-99' }, 'Task not found'],
  ])('move-task with %s is a tool error', async (_label, input, message) => {
    const { users, todo } = seedColumns()

    const result = await callTool(users.owner.id, 'move-task', {
      ...MOVE_INPUT,
      ...input,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toContain(message)
    expect(columnOf(todo.id)).toEqual([1])
  })

  test('move-task with an ambiguous status is a tool error', async () => {
    const { users, project } = seedColumns()

    addStatus(project.id, 'd', { name: 'In review' })

    const result = await callTool(users.owner.id, 'move-task', MOVE_INPUT)

    expect(textOf(result)).toContain('Several statuses')
  })

  test('move-task lets a guest move only their own task', async () => {
    const { users, project, review, moved } = seedColumns()

    addProjectGuest(project, users.guest.id)

    const refused = await callTool(users.guest.id, 'move-task', MOVE_INPUT)

    moved.assigneeId = users.guest.id

    const allowed = await callTool(users.guest.id, 'move-task', MOVE_INPUT)

    expect(textOf(refused)).toContain('may not do this')
    expect(allowed.isError).toBeFalsy()
    expect(moved.statusId).toBe(review.id)
  })

  test('delete-task trashes the task with its subtasks', async () => {
    const { users, project, todo, moved } = seedColumns()

    const child = addTask(project, todo.id, users.owner.id, { parentId: moved.id })

    const result = await callTool(users.owner.id, 'delete-task', taskToolInput(1))

    expect(result.isError).toBeFalsy()
    expect(result.content).toEqual([])
    expect(moved.deletedAt).not.toBeNull()
    expect(child.deletedAt).not.toBeNull()
  })

  test('delete-task lets a member delete only their own task', async () => {
    const { users, moved } = seedColumns()

    const refused = await callTool(users.member.id, 'delete-task', taskToolInput(1))

    moved.creatorId = users.member.id

    const allowed = await callTool(users.member.id, 'delete-task', taskToolInput(1))

    expect(textOf(refused)).toContain('may not do this')
    expect(allowed.isError).toBeFalsy()
  })

  test.each([
    ['move-task', MOVE_INPUT],
    ['delete-task', taskToolInput(1)],
  ])('%s hides a project from others and needs tasks:write', async (name, input) => {
    const { teamId, users, moved, todo } = seedColumns()

    const stranger = seedTeam('other').users.owner

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const outside = await callTool(stranger.id, name, input)
    const guest = await callTool(users.guest.id, name, input)

    expect(textOf(outside)).toBe('Workspace not found')
    expect(guest.isError).toBe(true)
    await expect(
      callTool(users.owner.id, name, input, ['tasks:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
    expect(moved).toMatchObject({ statusId: todo.id, deletedAt: null })
  })

  test('delete-task refuses a guest before looking the task up', async () => {
    const { users } = seedColumns()

    const result = await callTool(users.guest.id, 'delete-task', taskToolInput(99))

    expect(textOf(result)).toBe('Your role does not allow this')
  })

  test('move-task hides a project from a guest of another one', async () => {
    const { teamId, users } = seedColumns()

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const result = await callTool(users.guest.id, 'move-task', MOVE_INPUT)

    expect(textOf(result)).toBe('Project not found')
  })

  test.each([
    ['move-task', MOVE_INPUT],
    ['delete-task', taskToolInput(1)],
  ])('%s in an archived project is a tool error', async (name, input) => {
    const { users, project } = seedColumns()

    project.archivedAt = new Date()

    const result = await callTool(users.owner.id, name, input)

    expect(textOf(result)).toMatch(/archived/)
  })
})
