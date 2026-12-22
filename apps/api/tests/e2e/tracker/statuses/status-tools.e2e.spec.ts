import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  STATUSES_PER_PROJECT_MAX,
  statusesResponseSchema,
  statusResponseSchema,
} from '@atrium/shared'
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

  addStatus(id, 'b', { name: 'Done', category: 'done', color: 'green' })
  addStatus(id, 'a', { name: 'To do', category: 'unstarted', color: 'blue' })

  return seed
}

function namesOf(projectId: string) {
  return listStatuses(projectId).map(({ name }) => name)
}

const NEW_STATUS = { ...PROJECT_TOOL_INPUT, name: 'QA', category: 'started' }

describe('MCP tools of statuses', () => {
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

    expect(hints).toMatchObject({
      'list-statuses': { readOnlyHint: true },
      'create-status': { destructiveHint: false },
    })

    await client.close()
  })

  test('list-statuses answers names, categories and colors in board order', async () => {
    const { users } = seedBoard()

    const result = await callTool(
      users.member.id,
      'list-statuses',
      PROJECT_TOOL_INPUT,
    )

    const { statuses } = statusesResponseSchema.parse(JSON.parse(textOf(result)))

    expect(
      statuses.map(({ name, category, color }) => [name, category, color]),
    ).toEqual([
      ['To do', 'unstarted', 'blue'],
      ['Done', 'done', 'green'],
    ])
  })

  test('list-statuses reads an archived project', async () => {
    const { teamId, users } = seedProject()

    addStatus(addProject(teamId, 'OLD', { archivedAt: new Date() }).id, 'a')

    const result = await callTool(users.member.id, 'list-statuses', {
      slug: TEAM_SLUG,
      key: 'OLD',
    })

    expect(result.isError).toBeFalsy()
  })

  test('create-status puts a gray status at the end', async () => {
    const { users, project } = seedBoard()

    const result = await callTool(users.admin.id, 'create-status', NEW_STATUS)

    const { status } = statusResponseSchema.parse(JSON.parse(textOf(result)))

    expect(status).toMatchObject({ name: 'QA', category: 'started', color: 'gray' })
    expect(namesOf(project.id)).toEqual(['To do', 'Done', 'QA'])
  })

  test('create-status on a full board is a tool error', async () => {
    const { users, project } = seedProject()

    for (let count = 0; count < STATUSES_PER_PROJECT_MAX; count += 1) {
      addStatus(project.id, `a${count}`)
    }

    const result = await callTool(users.owner.id, 'create-status', NEW_STATUS)

    expect(result.isError).toBe(true)
    expect(db.statuses).toHaveLength(STATUSES_PER_PROJECT_MAX)
  })

  test('create-status in an archived project is a tool error', async () => {
    const { teamId, users } = seedProject()

    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const result = await callTool(users.owner.id, 'create-status', {
      ...NEW_STATUS,
      key: 'OLD',
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toMatch(/archived/)
    expect(db.statuses).toHaveLength(0)
  })

  test('a guest reads the statuses only of the projects they were added to', async () => {
    const { teamId, users, project } = seedBoard()

    addProject(teamId, 'OPS')

    addProjectGuest(project, users.guest.id)

    const visible = await callTool(
      users.guest.id,
      'list-statuses',
      PROJECT_TOOL_INPUT,
    )

    const hidden = await callTool(users.guest.id, 'list-statuses', {
      slug: TEAM_SLUG,
      key: 'OPS',
    })

    expect(visible.isError).toBeFalsy()
    expect(textOf(hidden)).toBe('Project not found')
  })

  test.each(['member', 'guest'] as const)(
    'create-status by a %s is a tool error and adds nothing',
    async (role) => {
      const { users } = seedProject()

      const result = await callTool(users[role].id, 'create-status', NEW_STATUS)

      expect(textOf(result)).toBe('Your role does not allow this')
      expect(db.statuses).toHaveLength(0)
    },
  )

  test.each([
    ['list-statuses', PROJECT_TOOL_INPUT],
    ['create-status', NEW_STATUS],
  ] as const)('%s in a workspace of others is a tool error', async (name, input) => {
    seedProject()

    const stranger = seedTeam('other').users.owner

    const result = await callTool(stranger.id, name, input)

    expect(textOf(result)).toBe('Workspace not found')
    expect(db.statuses).toHaveLength(0)
  })

  test.each([
    ['list-statuses', PROJECT_TOOL_INPUT, 'projects:write'],
    ['create-status', NEW_STATUS, 'projects:read'],
  ] as const)('%s without its scope is refused', async (name, input, scope) => {
    const { users } = seedProject()

    await expect(
      callTool(users.owner.id, name, input, [scope]),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    expect(db.statuses).toHaveLength(0)
  })
})
