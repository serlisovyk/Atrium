import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { sprintsResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import {
  createProjectToolCaller,
  PROJECT_TOOL_INPUT,
  PROJECT_TOOL_SCOPES,
} from '@tests/support/domain/project-tools'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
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

function seedSprints() {
  const seed = seedSprintProject()

  addSprint(seed.project, { name: 'First', state: 'completed' })
  addSprint(seed.project, { name: 'Second', state: 'active' })
  addSprint(addProject(seed.teamId, 'OPS', { sprintsEnabled: true }))

  return seed
}

describe('MCP tool list-sprints', () => {
  test('is listed as read-only', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(
      app,
      api,
      users.owner.id,
      PROJECT_TOOL_SCOPES,
    )

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'list-sprints')

    expect(tool?.annotations).toEqual({ readOnlyHint: true })

    await client.close()
  })

  test('answers the sprints of the project with their states', async () => {
    const { users } = seedSprints()

    const result = await callTool(
      users.member.id,
      'list-sprints',
      PROJECT_TOOL_INPUT,
    )

    const { sprints } = sprintsResponseSchema.parse(JSON.parse(textOf(result)))

    expect(sprints.map(({ name, state }) => [name, state])).toEqual([
      ['First', 'completed'],
      ['Second', 'active'],
    ])
  })

  test('lets a guest read only their projects', async () => {
    const { users, project } = seedSprints()

    addProjectGuest(project, users.guest.id)

    const own = await callTool(users.guest.id, 'list-sprints', PROJECT_TOOL_INPUT)

    const hidden = await callTool(users.guest.id, 'list-sprints', {
      slug: TEAM_SLUG,
      key: 'OPS',
    })

    expect(own.isError).toBeFalsy()
    expect(textOf(hidden)).toBe('Project not found')
  })

  test('hides the workspace from a stranger', async () => {
    seedSprints()

    const stranger = seedTeam('other').users.owner

    const result = await callTool(stranger.id, 'list-sprints', PROJECT_TOOL_INPUT)

    expect(textOf(result)).toBe('Workspace not found')
  })

  test('refuses a token without projects:read', async () => {
    const { users } = seedSprints()

    await expect(
      callTool(users.owner.id, 'list-sprints', PROJECT_TOOL_INPUT, ['tasks:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
  })
})
