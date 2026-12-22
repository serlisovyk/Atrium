import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { toolWorkspaceResponseSchema } from '@tests/support/domain/tool-answers'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const FOREIGN_SLUG = 'foreign'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

function storedWorkspaces() {
  return db.workspaces.map(({ name, slug }) => ({ name, slug }))
}

describe('MCP tools that change workspaces', () => {
  test('offer no way to delete a workspace or to hand it over', async () => {
    const user = addUser('Ada')

    const client = await connectWithToken(app, api, user.id, ['workspaces:write'])

    const { tools } = await client.listTools()

    const workspaceTools = tools
      .map(({ name }) => name)
      .filter((name) => name.includes('workspace'))
      .sort()

    expect(workspaceTools).toEqual([
      'create-workspace',
      'get-workspace',
      'get-workspace-audit',
      'list-my-workspaces',
      'update-workspace',
    ])

    await client.close()
  })

  test('mark create-workspace as not destructive and leave update-workspace as is', async () => {
    const user = addUser('Ada')

    const client = await connectWithToken(app, api, user.id, ['workspaces:write'])

    const { tools } = await client.listTools()

    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [name, annotations]),
    )

    expect(hints['create-workspace']?.destructiveHint).toBe(false)
    expect(hints['update-workspace']?.destructiveHint).toBeUndefined()

    await client.close()
  })

  test('create-workspace makes the token owner its owner, the slug from the name', async () => {
    const user = addUser('Ada')

    const client = await connectWithToken(app, api, user.id, ['workspaces:write'])

    const result = await client.callTool({
      name: 'create-workspace',
      arguments: { name: 'Acme Labs' },
    })

    const { workspace } = toolWorkspaceResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(workspace).toMatchObject({
      name: 'Acme Labs',
      slug: 'acme-labs',
      role: OWNER,
    })
    expect(roleOf(user.id, workspace.id)).toBe(OWNER)

    await client.close()
  })

  test('create-workspace with a taken slug is a tool error', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users[OWNER].id, [
      'workspaces:write',
    ])

    const result = await client.callTool({
      name: 'create-workspace',
      arguments: { name: 'Copy', slug: TEAM_SLUG },
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Slug is already taken')
    expect(db.workspaces).toHaveLength(1)

    await client.close()
  })

  test.each([OWNER, ADMIN])(
    'update-workspace renames it and moves the slug for the %s',
    async (role) => {
      const { users } = seedTeam()

      const client = await connectWithToken(app, api, users[role].id, [
        'workspaces:write',
      ])

      const result = await client.callTool({
        name: 'update-workspace',
        arguments: { slug: TEAM_SLUG, changes: { name: 'Acme', slug: 'acme' } },
      })

      const { workspace } = toolWorkspaceResponseSchema.parse(
        JSON.parse(textOf(result)),
      )

      expect(workspace).toMatchObject({ name: 'Acme', slug: 'acme', role })
      expect(storedWorkspaces()).toEqual([{ name: 'Acme', slug: 'acme' }])

      await client.close()
    },
  )

  test.each([MEMBER, GUEST])(
    'update-workspace refuses the %s with the message of the route',
    async (role) => {
      const { users } = seedTeam()

      const client = await connectWithToken(app, api, users[role].id, [
        'workspaces:write',
      ])

      const result = await client.callTool({
        name: 'update-workspace',
        arguments: { slug: TEAM_SLUG, changes: { name: 'Acme' } },
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(storedWorkspaces()).toEqual([{ name: TEAM_SLUG, slug: TEAM_SLUG }])

      await client.close()
    },
  )

  test('update-workspace of a foreign slug is a tool error "not found"', async () => {
    const { users } = seedTeam()

    const { id: workspaceId } = addWorkspace(FOREIGN_SLUG)

    join(addUser('Grace').id, workspaceId, OWNER)

    const client = await connectWithToken(app, api, users[OWNER].id, [
      'workspaces:write',
    ])

    const result = await client.callTool({
      name: 'update-workspace',
      arguments: { slug: FOREIGN_SLUG, changes: { name: 'Mine' } },
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Workspace not found')
    expect(storedWorkspaces()).toContainEqual({
      name: FOREIGN_SLUG,
      slug: FOREIGN_SLUG,
    })

    await client.close()
  })

  test.each([
    ['no change', { slug: TEAM_SLUG, changes: {} }],
    ['no changes object', { slug: TEAM_SLUG }],
    ['a malformed new slug', { slug: TEAM_SLUG, changes: { slug: 'No Way' } }],
  ])(
    'update-workspace with %s is a tool error and saves nothing',
    async (_label, input) => {
      const { users } = seedTeam()

      const client = await connectWithToken(app, api, users[OWNER].id, [
        'workspaces:write',
      ])

      const result = await client.callTool({
        name: 'update-workspace',
        arguments: input,
      })

      expect(result.isError).toBe(true)
      expect(storedWorkspaces()).toEqual([{ name: TEAM_SLUG, slug: TEAM_SLUG }])

      await client.close()
    },
  )

  test.each([
    ['create-workspace', { name: 'Acme' }],
    ['update-workspace', { slug: TEAM_SLUG, changes: { name: 'Acme' } }],
  ])(
    '%s without workspaces:write is refused and saves nothing',
    async (name, input) => {
      const { users } = seedTeam()

      const client = await connectWithToken(app, api, users[OWNER].id, [
        'workspaces:read',
      ])

      await expect(
        client.callTool({ name, arguments: input }),
      ).rejects.toBeInstanceOf(InsufficientScopeError)

      expect(storedWorkspaces()).toEqual([{ name: TEAM_SLUG, slug: TEAM_SLUG }])

      await client.close()
    },
  )
})
