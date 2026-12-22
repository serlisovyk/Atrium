import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { statusResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { seedProject } from '@tests/support/domain/guest-project'
import {
  createProjectToolCaller,
  PROJECT_TOOL_INPUT,
  PROJECT_TOOL_SCOPES,
} from '@tests/support/domain/project-tools'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import {
  addProject,
  addProjectGuest,
  addStatus,
  listStatuses,
} from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createProjectToolCaller>

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  callTool = createProjectToolCaller(app, api)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

function seedBoard() {
  const seed = seedProject()
  const { id } = seed.project

  const todo = addStatus(id, 'a', { name: 'To do', category: 'unstarted' })
  const review = addStatus(id, 'b', { name: 'На перевірці', category: 'started' })
  const done = addStatus(id, 'c', { name: 'Done', category: 'done' })

  return { ...seed, todo, review, done }
}

function namesOf(projectId: string) {
  return listStatuses(projectId).map(({ name }) => name)
}

const BOARD_NAMES = ['To do', 'На перевірці', 'Done']

const CALLS = [
  ['update-status', { ...PROJECT_TOOL_INPUT, status: 'To do', name: 'Next' }],
  ['reorder-status', { ...PROJECT_TOOL_INPUT, status: 'Done' }],
  ['delete-status', { ...PROJECT_TOOL_INPUT, status: 'На перевірці' }],
] as const

describe('MCP tools that change a status chosen by its name', () => {
  test('lists the tools with their hints', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(
      app,
      api,
      users.owner.id,
      PROJECT_TOOL_SCOPES,
    )

    const { tools } = await client.listTools()

    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [name, annotations]),
    )

    expect(hints).toMatchObject({ 'delete-status': { destructiveHint: true } })
    expect(Object.keys(hints)).toEqual(
      expect.arrayContaining(['update-status', 'reorder-status']),
    )
    expect(hints['update-status']?.destructiveHint).toBeUndefined()
    expect(hints['reorder-status']?.destructiveHint).toBeUndefined()

    await client.close()
  })

  test('update-status finds the status ignoring case and outer spaces', async () => {
    const { users, review } = seedBoard()

    const result = await callTool(users.admin.id, 'update-status', {
      ...PROJECT_TOOL_INPUT,
      status: '  на ПЕРЕВІРЦІ ',
      name: 'QA',
      color: 'purple',
    })

    const { status } = statusResponseSchema.parse(JSON.parse(textOf(result)))

    expect(status).toEqual({
      id: review.id,
      name: 'QA',
      color: 'purple',
      category: 'started',
    })
  })

  test('update-status changes the category', async () => {
    const { users, project } = seedBoard()

    await callTool(users.owner.id, 'update-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'на перевірці',
      category: 'done',
    })

    expect(listStatuses(project.id)[1]?.category).toBe('done')
  })

  test.each([
    ['the only done status', { status: 'Done', category: 'canceled' }],
    ['no change', { status: 'Done' }],
    ['an empty name', { status: 'Done', name: ' ' }],
  ])('update-status with %s is a tool error', async (_label, input) => {
    const { users, project, done } = seedBoard()

    const result = await callTool(users.owner.id, 'update-status', {
      ...PROJECT_TOOL_INPUT,
      ...input,
    })

    expect(result.isError).toBe(true)
    expect(listStatuses(project.id)[2]).toEqual(done)
  })

  test('a name taken by two statuses chooses neither of them', async () => {
    const { users, project } = seedBoard()

    const renamed = await callTool(users.owner.id, 'update-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'To do',
      name: 'done',
    })

    const ambiguous = await callTool(users.owner.id, 'update-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'DONE',
      color: 'red',
    })

    expect(renamed.isError).toBeFalsy()
    expect(textOf(ambiguous)).toBe(
      'Several statuses of the project are named "DONE": rename one of them in the web app',
    )
    expect(listStatuses(project.id).map(({ color }) => color)).toEqual([
      'gray',
      'gray',
      'gray',
    ])
  })

  test.each([
    ['update-status', { status: 'QA', name: 'Next' }],
    ['reorder-status', { status: 'QA' }],
    ['reorder-status', { status: 'Done', after: 'QA' }],
    ['delete-status', { status: 'QA' }],
    ['delete-status', { status: 'На перевірці', moveTo: 'QA' }],
  ])('%s with an unknown name in %o is a tool error', async (name, input) => {
    const { users, project } = seedBoard()

    const result = await callTool(users.owner.id, name, {
      ...PROJECT_TOOL_INPUT,
      ...input,
    })

    expect(textOf(result)).toBe('The project has no status named "QA"')
    expect(namesOf(project.id)).toEqual(BOARD_NAMES)
  })

  test.each([
    ['first without after', { status: 'Done' }, ['Done', 'To do', 'На перевірці']],
    [
      'right after the named status',
      { status: 'Done', after: 'to do' },
      ['To do', 'Done', 'На перевірці'],
    ],
  ])('reorder-status puts the status %s', async (_label, input, expected) => {
    const { users, project } = seedBoard()

    await callTool(users.owner.id, 'reorder-status', {
      ...PROJECT_TOOL_INPUT,
      ...input,
    })

    expect(namesOf(project.id)).toEqual(expected)
  })

  test('reorder-status after the status itself is a tool error', async () => {
    const { users, project } = seedBoard()

    const result = await callTool(users.owner.id, 'reorder-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'Done',
      after: 'Done',
    })

    expect(result.isError).toBe(true)
    expect(namesOf(project.id)).toEqual(BOARD_NAMES)
  })

  test('create-status and reorder-status add a status before Done', async () => {
    const { users, project } = seedBoard()

    await callTool(users.owner.id, 'create-status', {
      ...PROJECT_TOOL_INPUT,
      name: 'QA',
      category: 'started',
    })

    await callTool(users.owner.id, 'reorder-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'QA',
      after: 'На перевірці',
    })

    expect(namesOf(project.id)).toEqual(['To do', 'На перевірці', 'QA', 'Done'])
  })

  test('delete-status deletes an empty status', async () => {
    const { users, project } = seedBoard()

    const result = await callTool(users.owner.id, 'delete-status', {
      ...PROJECT_TOOL_INPUT,
      status: 'на перевірці',
    })

    expect(result.isError).toBeFalsy()
    expect(namesOf(project.id)).toEqual(['To do', 'Done'])
  })

  test.each([
    ['a task', null],
    ['only a trashed task', new Date()],
  ])(
    'delete-status of a status with %s and no moveTo names moveTo',
    async (_label, deletedAt) => {
      const { users, project, review } = seedBoard()

      addTask(project, review.id, users.owner.id, { deletedAt })

      const result = await callTool(users.owner.id, 'delete-status', {
        ...PROJECT_TOOL_INPUT,
        status: review.name,
      })

      expect(textOf(result)).toBe(
        'The status holds tasks: name the status to move them to in moveTo',
      )
      expect(namesOf(project.id)).toEqual(BOARD_NAMES)
    },
  )

  test('delete-status moves the tasks to the status of moveTo', async () => {
    const { users, project, review, todo } = seedBoard()

    addTask(project, review.id, users.owner.id)

    await callTool(users.owner.id, 'delete-status', {
      ...PROJECT_TOOL_INPUT,
      status: review.name,
      moveTo: 'TO DO',
    })

    expect(namesOf(project.id)).toEqual(['To do', 'Done'])
    expect(db.tasks.map(({ statusId }) => statusId)).toEqual([todo.id])
  })

  test.each(['To do', 'Done'])(
    'delete-status of %s, the last of a required category, is a tool error',
    async (status) => {
      const { users, project, todo } = seedBoard()

      db.statuses.splice(db.statuses.indexOf(todo) + 1, 1)

      const result = await callTool(users.owner.id, 'delete-status', {
        ...PROJECT_TOOL_INPUT,
        status,
      })

      expect(textOf(result)).toBe(
        'A project needs at least one open status and one done status',
      )
      expect(namesOf(project.id)).toEqual(['To do', 'Done'])
    },
  )

  test.each(CALLS)(
    '%s in an archived project is a tool error',
    async (name, input) => {
      const { users, project } = seedBoard()

      project.archivedAt = new Date()

      const result = await callTool(users.owner.id, name, input)

      expect(textOf(result)).toMatch(/archived/)
      expect(namesOf(project.id)).toEqual(BOARD_NAMES)
    },
  )

  test.each(CALLS)('%s by a member is a tool error', async (name, input) => {
    const { users, project } = seedBoard()

    const result = await callTool(users.member.id, name, input)

    expect(textOf(result)).toBe('Your role does not allow this')
    expect(namesOf(project.id)).toEqual(BOARD_NAMES)
  })

  test.each(CALLS)(
    '%s by a guest of another project is a tool error',
    async (name, input) => {
      const { teamId, users, project } = seedBoard()

      addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

      const result = await callTool(users.guest.id, name, input)

      expect(textOf(result)).toBe('Your role does not allow this')
      expect(namesOf(project.id)).toEqual(BOARD_NAMES)
    },
  )

  test.each(CALLS)(
    '%s in a workspace of others is a tool error',
    async (name, input) => {
      const { project } = seedBoard()

      const stranger = seedTeam('other').users.owner

      const result = await callTool(stranger.id, name, input)

      expect(textOf(result)).toBe('Workspace not found')
      expect(namesOf(project.id)).toEqual(BOARD_NAMES)
    },
  )

  test.each(CALLS)(
    '%s of an unknown project is a tool error',
    async (name, input) => {
      const { users } = seedBoard()

      const result = await callTool(users.owner.id, name, {
        ...input,
        slug: TEAM_SLUG,
        key: 'NOPE',
      })

      expect(textOf(result)).toBe('Project not found')
    },
  )

  test.each(CALLS)('%s without projects:write is refused', async (name, input) => {
    const { users, project } = seedBoard()

    await expect(
      callTool(users.owner.id, name, input, ['projects:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    expect(namesOf(project.id)).toEqual(BOARD_NAMES)
  })
})
