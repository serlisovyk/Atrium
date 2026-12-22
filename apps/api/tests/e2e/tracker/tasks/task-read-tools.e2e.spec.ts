import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createTaskToolCaller,
  listAnswerOf,
  taskAnswerOf,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
  taskToolInput,
} from '@tests/support/domain/task-tools'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask, addTaskLink } from '@tests/support/seed/tasks'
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

const PROJECT_INPUT = { slug: TEAM_SLUG, key: PROJECT_KEY }

function seedTasks() {
  const board = seedNamedBoard()
  const { project, todo, review, done, users } = board

  const first = addTask(project, todo.id, users.owner.id, {
    title: 'Write the plan',
    description: 'A long text',
    assigneeId: users.member.id,
    priority: 'high',
  })

  const second = addTask(project, review.id, users.owner.id, { title: 'Review' })

  const third = addTask(project, done.id, users.owner.id, {
    title: 'Ship it',
    closedAt: new Date(),
  })

  return { ...board, first, second, third }
}

function keysOf(body: { tasks: { key: string }[] }) {
  return body.tasks.map(({ key }) => key)
}

describe('MCP tools that read tasks', () => {
  test('are listed as read-only', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [name, annotations]),
    )

    expect(hints).toMatchObject({
      'list-tasks': { readOnlyHint: true },
      'get-task': { readOnlyHint: true },
    })

    await client.close()
  })

  test('list-tasks answers a page of tasks without descriptions', async () => {
    const { users } = seedTasks()

    const body = listAnswerOf(
      await callTool(users.owner.id, 'list-tasks', PROJECT_INPUT),
    )

    expect(body.total).toBe(3)
    expect(keysOf(body)).toEqual(['WEB-1', 'WEB-2', 'WEB-3'])
    expect(body.tasks[0]).toMatchObject({ title: 'Write the plan' })
  })

  test.each([
    ['a status by name in any case', { status: ' in REVIEW ' }, ['WEB-2']],
    ['a category', { category: ['done'] }, ['WEB-3']],
    ['a priority', { priority: ['high'] }, ['WEB-1']],
    ['no assignee', { assignee: 'none' }, ['WEB-2', 'WEB-3']],
    ['a search by title', { search: 'ship' }, ['WEB-3']],
    [
      'a sort and a page',
      { sort: 'number', direction: 'desc', page: 2, pageSize: 1 },
      ['WEB-2'],
    ],
  ])('list-tasks filters by %s', async (_label, filter, keys) => {
    const { users } = seedTasks()

    const result = await callTool(users.owner.id, 'list-tasks', {
      ...PROJECT_INPUT,
      ...filter,
    })

    expect(keysOf(listAnswerOf(result))).toEqual(keys)
  })

  test('list-tasks filters by an assignee email and by me', async () => {
    const { users } = seedTasks()

    const byEmail = await callTool(users.owner.id, 'list-tasks', {
      ...PROJECT_INPUT,
      assignee: users.member.email,
    })

    const mine = await callTool(users.member.id, 'list-tasks', {
      ...PROJECT_INPUT,
      assignee: 'me',
    })

    expect(keysOf(listAnswerOf(byEmail))).toEqual(['WEB-1'])
    expect(keysOf(listAnswerOf(mine))).toEqual(['WEB-1'])
  })

  test('list-tasks is always a page', async () => {
    const { users, project, todo } = seedNamedBoard()

    Array.from({ length: 51 }, () => addTask(project, todo.id, users.owner.id))

    const body = listAnswerOf(
      await callTool(users.owner.id, 'list-tasks', PROJECT_INPUT),
    )

    expect(body.total).toBe(51)
    expect(body.tasks).toHaveLength(50)
  })

  test.each([
    ['an unknown status', { status: 'QA' }, 'The project has no status named "QA"'],
    ['an unknown email', { assignee: 'nobody@atrium.test' }, 'Member not found'],
    ['a deadline without today', { deadline: ['overdue'] }, 'today'],
  ])('list-tasks with %s is a tool error', async (_label, filter, message) => {
    const { users } = seedTasks()

    const result = await callTool(users.owner.id, 'list-tasks', {
      ...PROJECT_INPUT,
      ...filter,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toContain(message)
  })

  test('get-task answers the task, its links and subtasks', async () => {
    const { users, project, todo, first, second } = seedTasks()

    addTask(project, todo.id, users.owner.id, {
      parentId: first.id,
      description: 'Part',
    })
    addTaskLink(first.id, second.id, 'blocks', users.owner.id)

    const result = await callTool(users.owner.id, 'get-task', {
      slug: TEAM_SLUG,
      task: ' web - 1 ',
    })

    const body = taskAnswerOf(result)

    expect(body.task).toMatchObject({ key: 'WEB-1', description: 'A long text' })
    expect(body.links.blocks).toEqual([expect.objectContaining({ key: 'WEB-2' })])
    expect(body.subtasks).toEqual([
      expect.objectContaining({ key: 'WEB-4', parentKey: 'WEB-1' }),
    ])
  })

  test('get-task answers the first 100 subtasks', async () => {
    const { users, project, todo } = seedNamedBoard()

    const parent = addTask(project, todo.id, users.owner.id)

    Array.from({ length: 101 }, () =>
      addTask(project, todo.id, users.owner.id, { parentId: parent.id }),
    )

    const body = taskAnswerOf(
      await callTool(users.owner.id, 'get-task', taskToolInput(1)),
    )

    expect(body.subtasks).toHaveLength(100)
    expect(body.task.subtaskProgress.total).toBe(101)
  })

  test.each(['WEB', 'WEB-0', 'WEB 1', '1', 'WEB-1x', 'W-1'])(
    'get-task of %j names the form of a task',
    async (task) => {
      const { users } = seedTasks()

      const result = await callTool(users.owner.id, 'get-task', {
        slug: TEAM_SLUG,
        task,
      })

      expect(textOf(result)).toContain('such as WEB-12')
    },
  )

  test.each([
    ['an unknown task', taskToolInput(99), 'Task not found'],
    ['an unknown project', { slug: TEAM_SLUG, task: 'NOPE-1' }, 'Project not found'],
  ])('get-task of %s is a tool error', async (_label, input, message) => {
    const { users } = seedTasks()

    const result = await callTool(users.owner.id, 'get-task', input)

    expect(textOf(result)).toBe(message)
  })

  test('get-task of a trashed task is not found', async () => {
    const { users, second } = seedTasks()

    second.deletedAt = new Date()

    const result = await callTool(users.owner.id, 'get-task', taskToolInput(2))

    expect(textOf(result)).toBe('Task not found')
  })

  test.each([
    ['list-tasks', PROJECT_INPUT],
    ['get-task', taskToolInput(1)],
  ])('%s hides a project from others', async (name, input) => {
    const { teamId, users } = seedTasks()

    const stranger = seedTeam('other').users.owner

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const outside = await callTool(stranger.id, name, input)
    const hidden = await callTool(users.guest.id, name, input)

    expect(textOf(outside)).toBe('Workspace not found')
    expect(textOf(hidden)).toBe('Project not found')
  })

  test.each([
    ['list-tasks', PROJECT_INPUT],
    ['get-task', taskToolInput(1)],
  ])('%s serves a guest of the project', async (name, input) => {
    const { users, project } = seedTasks()

    addProjectGuest(project, users.guest.id)

    const result = await callTool(users.guest.id, name, input)

    expect(result.isError).toBeFalsy()
  })

  test.each([
    ['list-tasks', PROJECT_INPUT],
    ['get-task', taskToolInput(1)],
  ])('%s without tasks:read is refused', async (name, input) => {
    const { users } = seedTasks()

    await expect(
      callTool(users.owner.id, name, input, ['projects:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
  })
})
