import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { labelsResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import {
  createProjectToolCaller,
  PROJECT_TOOL_INPUT,
  PROJECT_TOOL_SCOPES,
} from '@tests/support/domain/project-tools'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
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

function seedLabels() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY)

  const ui = addLabel(project.id, 'UI', { color: 'blue' })
  const bug = addLabel(project.id, 'Bug', { color: 'red' })

  addLabel(addProject(teamId, 'OPS').id, 'Elsewhere')

  return { teamId, users, project, ui, bug }
}

describe('MCP tool list-labels', () => {
  test('is listed as read-only', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(
      app,
      api,
      users.owner.id,
      PROJECT_TOOL_SCOPES,
    )

    const { tools } = await client.listTools()

    const tool = tools.find(({ name }) => name === 'list-labels')

    expect(tool?.annotations).toEqual({ readOnlyHint: true })

    await client.close()
  })

  test('answers the labels of the project by name', async () => {
    const { users, ui, bug } = seedLabels()

    const result = await callTool(users.member.id, 'list-labels', PROJECT_TOOL_INPUT)

    const { labels } = labelsResponseSchema.parse(JSON.parse(textOf(result)))

    expect(labels).toEqual([
      { id: bug.id, name: 'Bug', color: 'red' },
      { id: ui.id, name: 'UI', color: 'blue' },
    ])
  })

  test('lets a guest read only their projects', async () => {
    const { users, project } = seedLabels()

    addProjectGuest(project, users.guest.id)

    const own = await callTool(users.guest.id, 'list-labels', PROJECT_TOOL_INPUT)

    const hidden = await callTool(users.guest.id, 'list-labels', {
      slug: TEAM_SLUG,
      key: 'OPS',
    })

    expect(own.isError).toBeFalsy()
    expect(textOf(hidden)).toBe('Project not found')
  })

  test('hides the workspace from a stranger', async () => {
    seedLabels()

    const stranger = seedTeam('other').users.owner

    const result = await callTool(stranger.id, 'list-labels', PROJECT_TOOL_INPUT)

    expect(textOf(result)).toBe('Workspace not found')
  })

  test('refuses a token without projects:read', async () => {
    const { users } = seedLabels()

    await expect(
      callTool(users.owner.id, 'list-labels', PROJECT_TOOL_INPUT, ['tasks:read']),
    ).rejects.toBeInstanceOf(InsufficientScopeError)
  })
})
