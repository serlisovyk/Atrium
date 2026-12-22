import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { z } from 'zod'
import {
  invitesResponseSchema,
  WORKSPACE_ROLE,
  type AccessTokenScope,
} from '@atrium/shared'
import { MS_PER_DAY } from '@shared/constants'
import { hashToken } from '@shared/utils'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { storeInvite } from '@tests/support/domain/invite-link'
import { MEMBER_TOOL_SCOPES } from '@tests/support/domain/member-tools'
import { toolInviteSchema } from '@tests/support/domain/tool-answers'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import {
  connectWithToken,
  createToolCaller,
  textOf,
} from '@tests/support/http/mcp-client'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const WEB_URL = 'http://localhost:5173'

const toolInvitesResponseSchema = invitesResponseSchema.extend({
  invites: z.array(toolInviteSchema),
})

const createdInviteSchema = z.object({ invite: toolInviteSchema, link: z.url() })

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createToolCaller>

beforeAll(async () => {
  ;({ app, api } = await createTestApp({ config: { 'app.webUrl': WEB_URL } }))

  callTool = createToolCaller(app, api, MEMBER_TOOL_SCOPES)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

const LIST_INPUT = { slug: TEAM_SLUG }

const CREATE_INPUT = { slug: TEAM_SLUG, role: MEMBER }

const REVOKE_INPUT = { slug: TEAM_SLUG, id: UNKNOWN_ID }

const TOOL_CALLS = [
  ['list-invites', LIST_INPUT],
  ['create-invite', CREATE_INPUT],
  ['revoke-invite', REVOKE_INPUT],
] as const

function seedInvite() {
  const team = seedTeam()

  const invite = storeInvite(team.teamId, {
    id: UNKNOWN_ID,
    createdById: team.users.owner.id,
  })

  return { ...team, invite }
}

describe('MCP tools of invites', () => {
  test('lists the tools with their hints', async () => {
    const { users } = seedTeam()

    const client = await connectWithToken(
      app,
      api,
      users.owner.id,
      MEMBER_TOOL_SCOPES,
    )

    const { tools } = await client.listTools()

    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [name, annotations]),
    )

    expect(hints).toMatchObject({
      'list-invites': { readOnlyHint: true },
      'create-invite': { destructiveHint: false },
      'revoke-invite': { destructiveHint: true },
    })

    await client.close()
  })

  test('list-invites answers a page of the active invites without a token', async () => {
    const { users, invite } = seedInvite()

    const result = await callTool(users.admin.id, 'list-invites', LIST_INPUT)

    const page = toolInvitesResponseSchema.parse(JSON.parse(textOf(result)))

    expect(page).toMatchObject({ total: 1, page: 1, pageSize: 50 })
    expect(page.invites.map(({ id }) => id)).toEqual([invite.id])
    expect(textOf(result)).not.toContain(invite.tokenHash)
  })

  test.each([ADMIN, MEMBER, GUEST])(
    'create-invite answers the invite as %s with its ready link',
    async (role) => {
      const { users } = seedTeam()

      const result = await callTool(users.owner.id, 'create-invite', {
        slug: TEAM_SLUG,
        role,
      })

      const { invite, link } = createdInviteSchema.parse(JSON.parse(textOf(result)))

      const prefix = `${WEB_URL}/invite/`

      expect(invite).toMatchObject({ role, maxUses: 1, usedCount: 0 })
      expect(link.startsWith(prefix)).toBe(true)
      expect(db.invites[0]?.tokenHash).toBe(hashToken(link.slice(prefix.length)))
      expect(JSON.parse(textOf(result))).not.toHaveProperty('token')
    },
  )

  test('create-invite takes the expiry and the number of uses', async () => {
    const { users } = seedTeam()

    const result = await callTool(users.admin.id, 'create-invite', {
      ...CREATE_INPUT,
      expiresInDays: 30,
      maxUses: null,
    })

    const { invite } = createdInviteSchema.parse(JSON.parse(textOf(result)))

    expect(invite.maxUses).toBeNull()
    expect(new Date(invite.expiresAt).getTime()).toBeGreaterThan(
      Date.now() + 29 * MS_PER_DAY,
    )
  })

  test('create-invite of an admin by an admin is refused', async () => {
    const { users } = seedTeam()

    const result = await callTool(users.admin.id, 'create-invite', {
      slug: TEAM_SLUG,
      role: ADMIN,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Your role does not allow this')
    expect(db.invites).toHaveLength(0)
  })

  test('create-invite of an owner is refused by the input schema', async () => {
    const { users } = seedTeam()

    const result = await callTool(users.owner.id, 'create-invite', {
      slug: TEAM_SLUG,
      role: OWNER,
    })

    expect(result.isError).toBe(true)
    expect(db.invites).toHaveLength(0)
  })

  test('revoke-invite revokes an invite named by its id', async () => {
    const { users, invite } = seedInvite()

    const result = await callTool(users.admin.id, 'revoke-invite', REVOKE_INPUT)

    expect(result.isError).toBeUndefined()
    expect(invite.revokedAt).not.toBeNull()
  })

  test.each([
    ['an unknown', {}, '0195d6c0-0000-7000-8000-000000000009'],
    ['a revoked', { revokedAt: new Date() }, UNKNOWN_ID],
  ])('revoke-invite of %s invite is a tool error', async (_label, change, id) => {
    const { teamId, users } = seedTeam()

    storeInvite(teamId, { id: UNKNOWN_ID, ...change })

    const result = await callTool(users.owner.id, 'revoke-invite', {
      slug: TEAM_SLUG,
      id,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Invite not found')
  })

  test('revoke-invite of an invite of another workspace keeps it', async () => {
    const { users } = seedTeam()

    const invite = storeInvite(addWorkspace('other').id, { id: UNKNOWN_ID })

    const result = await callTool(users.owner.id, 'revoke-invite', REVOKE_INPUT)

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Invite not found')
    expect(invite.revokedAt).toBeNull()
  })

  test.each(
    TOOL_CALLS.flatMap(([name, input]) =>
      [MEMBER, GUEST].map((role) => [name, role, input] as const),
    ),
  )('%s by a %s is a tool error and changes nothing', async (name, role, input) => {
    const { users, invite } = seedInvite()

    const result = await callTool(users[role].id, name, input)

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Your role does not allow this')
    expect(db.invites).toHaveLength(1)
    expect(invite.revokedAt).toBeNull()
  })

  test.each(TOOL_CALLS)(
    '%s in a workspace of others is a tool error and changes nothing',
    async (name, input) => {
      const { invite } = seedInvite()

      const result = await callTool(addUser('Eve').id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')
      expect(db.invites).toHaveLength(1)
      expect(invite.revokedAt).toBeNull()
    },
  )

  test.each(TOOL_CALLS)('%s without its scope is refused', async (name, input) => {
    const { users, invite } = seedInvite()

    const otherScope: AccessTokenScope =
      name === 'list-invites' ? 'members:write' : 'members:read'

    await expect(
      callTool(users.owner.id, name, input, [otherScope]),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    expect(db.invites).toHaveLength(1)
    expect(invite.revokedAt).toBeNull()
  })
})
