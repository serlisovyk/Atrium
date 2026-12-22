import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  auditEventsResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { AuditEvent } from '@common/prisma/generated/client'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import {
  toolWorkspaceResponseSchema,
  toolWorkspacesResponseSchema,
} from '@tests/support/domain/tool-answers'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sentSqls, serveAuditLog } from '@tests/support/fakes/audit-log'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const FOREIGN_SLUG = 'foreign'

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

function addForeignWorkspace() {
  const { id: workspaceId } = addWorkspace(FOREIGN_SLUG, 'Foreign')

  join(addUser('Grace').id, workspaceId, OWNER)
}

function addEvent(workspaceId: string) {
  const event: AuditEvent = {
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.PROJECT_CREATED,
    actorId: crypto.randomUUID(),
    targetId: null,
    workspaceId,
    reason: null,
    details: null,
    createdAt: new Date('2026-11-15T09:00:00.000Z'),
  }

  db.auditEvents.push(event)

  return event
}

describe('MCP tools that read workspaces', () => {
  test('are listed as read only, with a slug and no id in their inputs', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users[OWNER].id, ['tasks:read'])

    const { tools } = await client.listTools()

    const readingTools = tools.filter(({ name }) =>
      ['list-my-workspaces', 'get-workspace', 'get-workspace-audit'].includes(name),
    )

    expect(readingTools).toHaveLength(3)
    expect(readingTools.every(({ annotations }) => annotations?.readOnlyHint)).toBe(
      true,
    )

    const audit = readingTools.find(({ name }) => name === 'get-workspace-audit')

    expect(Object.keys(audit?.inputSchema.properties ?? {}).sort()).toEqual([
      'from',
      'page',
      'pageSize',
      'searchTerm',
      'slug',
      'to',
      'type',
    ])

    await client.close()
  })

  test('list-my-workspaces answers only the workspaces of the token owner', async () => {
    const { users } = seedTeam()

    addForeignWorkspace()

    const client = await connectWithToken(app, api, users[MEMBER].id, [
      'workspaces:read',
    ])

    const result = await client.callTool({
      name: 'list-my-workspaces',
      arguments: {},
    })

    const { workspaces } = toolWorkspacesResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(workspaces.map(({ slug, role }) => ({ slug, role }))).toEqual([
      { slug: TEAM_SLUG, role: MEMBER },
    ])

    await client.close()
  })

  test('get-workspace answers it with the role and keeps the last workspace', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users[GUEST].id, [
      'workspaces:read',
    ])

    const result = await client.callTool({
      name: 'get-workspace',
      arguments: { slug: TEAM_SLUG },
    })

    const { workspace } = toolWorkspaceResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(workspace).toMatchObject({ slug: TEAM_SLUG, role: GUEST })
    expect(
      db.users.find(({ id }) => id === users[GUEST].id)?.lastWorkspaceId,
    ).toBeNull()

    await client.close()
  })

  test.each(['get-workspace', 'get-workspace-audit'])(
    '%s of a foreign slug is a tool error "not found"',
    async (name) => {
      const { users } = seedTeam()

      addForeignWorkspace()

      const client = await connectWithToken(app, api, users[OWNER].id, [
        'workspaces:read',
      ])

      const result = await client.callTool({
        name,
        arguments: { slug: FOREIGN_SLUG },
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')

      await client.close()
    },
  )

  test.each([OWNER, ADMIN])(
    'get-workspace-audit answers the log to the %s with the filters applied',
    async (role) => {
      const { teamId, users } = seedTeam()

      const event = addEvent(teamId)

      serveAuditLog()

      const client = await connectWithToken(app, api, users[role].id, [
        'workspaces:read',
      ])

      const result = await client.callTool({
        name: 'get-workspace-audit',
        arguments: { slug: TEAM_SLUG, type: 'project_created', pageSize: 5 },
      })

      const log = auditEventsResponseSchema.parse(JSON.parse(textOf(result)))

      expect(log.events.map(({ id }) => id)).toEqual([event.id])
      expect(log.pageSize).toBe(5)
      expect(sentSqls()[0]?.values).toContainEqual(['project_created'])

      await client.close()
    },
  )

  test.each([MEMBER, GUEST])(
    'get-workspace-audit answers the %s "not found", as the route does',
    async (role) => {
      const { users } = seedTeam()

      const client = await connectWithToken(app, api, users[role].id, [
        'workspaces:read',
      ])

      const result = await client.callTool({
        name: 'get-workspace-audit',
        arguments: { slug: TEAM_SLUG },
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')

      await client.close()
    },
  )

  test('get-workspace-audit refuses dates in the wrong order', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users[OWNER].id, [
      'workspaces:read',
    ])

    const result = await client.callTool({
      name: 'get-workspace-audit',
      arguments: { slug: TEAM_SLUG, from: '2026-12-02', to: '2026-12-01' },
    })

    expect(result.isError).toBe(true)
    expect(sentSqls()).toEqual([])

    await client.close()
  })

  test.each([
    ['list-my-workspaces', {}],
    ['get-workspace', { slug: TEAM_SLUG }],
    ['get-workspace-audit', { slug: TEAM_SLUG }],
  ])('%s without workspaces:read is refused', async (name, input) => {
    const { users } = seedTeam()

    const client = await connectWithToken(app, api, users[OWNER].id, [
      'workspaces:write',
    ])

    await expect(client.callTool({ name, arguments: input })).rejects.toBeInstanceOf(
      InsufficientScopeError,
    )

    await client.close()
  })
})
