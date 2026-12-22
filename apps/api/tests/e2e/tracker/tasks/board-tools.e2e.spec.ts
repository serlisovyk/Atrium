import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createTaskToolCaller,
  boardAnswerOf,
  seedNamedBoard,
  TASK_TOOL_SCOPES,
} from '@tests/support/domain/task-tools'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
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

const BOARD_INPUT = { slug: TEAM_SLUG, key: PROJECT_KEY }

describe('MCP tool get-board', () => {
  test('is listed as read-only', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users.owner.id, TASK_TOOL_SCOPES)

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'get-board')

    expect(tool?.annotations).toEqual({ readOnlyHint: true })

    await client.close()
  })

  test('answers the columns and the cards without descriptions', async () => {
    const { users, project, todo, review } = seedNamedBoard()

    addTask(project, review.id, users.owner.id, { description: 'Long' })
    addTask(project, todo.id, users.owner.id)

    const body = boardAnswerOf(
      await callTool(users.owner.id, 'get-board', BOARD_INPUT),
    )

    expect(body.statuses.map(({ name }) => name)).toEqual([
      'To do',
      'In Review',
      'Done',
    ])
    expect(body.tasks).toHaveLength(2)
    expect(body.hiddenTaskCounts).toEqual({})
  })

  test('keeps the first 30 cards of a column and counts the rest', async () => {
    const { users, project, todo, review } = seedNamedBoard()

    Array.from({ length: 32 }, () => addTask(project, todo.id, users.owner.id))
    addTask(project, review.id, users.owner.id)

    const body = boardAnswerOf(
      await callTool(users.owner.id, 'get-board', BOARD_INPUT),
    )

    expect(body.tasks).toHaveLength(31)
    expect(body.tasks.at(-1)).toMatchObject({ key: 'WEB-33' })
    expect(body.hiddenTaskCounts).toEqual({ [todo.id]: 2 })
  })

  test('takes the sprint filter of the board', async () => {
    const { users, project, todo } = seedNamedBoard()

    project.sprintsEnabled = true
    addTask(project, todo.id, users.owner.id)

    const body = boardAnswerOf(
      await callTool(users.owner.id, 'get-board', {
        ...BOARD_INPUT,
        sprint: ['active'],
      }),
    )

    expect(body.tasks).toEqual([])
  })

  test('hides a project from others and needs tasks:read', async () => {
    const { teamId, users, project } = seedNamedBoard()

    const stranger = seedTeam('other').users.owner

    addProjectGuest(addProject(teamId, 'OPS'), users.guest.id)

    const outside = await callTool(stranger.id, 'get-board', BOARD_INPUT)
    const hidden = await callTool(users.guest.id, 'get-board', BOARD_INPUT)

    addProjectGuest(project, users.guest.id)

    const added = await callTool(users.guest.id, 'get-board', BOARD_INPUT)

    expect(textOf(outside)).toBe('Workspace not found')
    expect(textOf(hidden)).toBe('Project not found')
    expect(added.isError).toBeFalsy()
    await expect(
      callTool(users.owner.id, 'get-board', BOARD_INPUT, ['projects:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
  })
})
