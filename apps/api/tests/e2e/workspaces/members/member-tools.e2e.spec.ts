import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE, type AccessTokenScope } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { MEMBER_TOOL_SCOPES } from '@tests/support/domain/member-tools'
import {
  toolMemberResponseSchema,
  toolMembersResponseSchema,
} from '@tests/support/domain/tool-answers'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import {
  connectWithToken,
  createToolCaller,
  textOf,
} from '@tests/support/http/mcp-client'
import { addUser } from '@tests/support/seed/users'
import { join, roleOf, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createToolCaller>

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  callTool = createToolCaller(app, api, MEMBER_TOOL_SCOPES)
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

const LIST_INPUT = { slug: TEAM_SLUG }

const REMOVE_INPUT = { slug: TEAM_SLUG, email: 'mia@example.com' }

const CHANGE_INPUT = { ...REMOVE_INPUT, role: ADMIN }

const TOOL_CALLS = [
  ['list-members', LIST_INPUT],
  ['change-member-role', CHANGE_INPUT],
  ['remove-member', REMOVE_INPUT],
] as const

const WRITE_CALLS = TOOL_CALLS.slice(1)

describe('MCP tools of members', () => {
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
      'list-members': { readOnlyHint: true },
      'change-member-role': { destructiveHint: true },
      'remove-member': { destructiveHint: true },
    })

    await client.close()
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'list-members answers the names, emails and roles to a %s',
    async (role) => {
      const { users } = seedTeam()

      const result = await callTool(users[role].id, 'list-members', LIST_INPUT)

      const { members } = toolMembersResponseSchema.parse(JSON.parse(textOf(result)))

      expect(members.map(({ name, email, role }) => [name, email, role])).toEqual([
        ['Owen', users.owner.email, OWNER],
        ['Alice', users.admin.email, ADMIN],
        ['Mia', users.member.email, MEMBER],
        ['Gus', users.guest.email, GUEST],
      ])
    },
  )

  test('change-member-role changes the role of a member named by email in any letter case', async () => {
    const { teamId, users } = seedTeam()

    const result = await callTool(users.owner.id, 'change-member-role', {
      ...CHANGE_INPUT,
      email: ' Mia@Example.com ',
    })

    const { member } = toolMemberResponseSchema.parse(JSON.parse(textOf(result)))

    expect(member).toMatchObject({ userId: users.member.id, role: ADMIN })
    expect(roleOf(users.member.id, teamId)).toBe(ADMIN)
  })

  test('remove-member removes a member named by email', async () => {
    const { teamId, users } = seedTeam()

    const result = await callTool(users.admin.id, 'remove-member', REMOVE_INPUT)

    expect(result.isError).toBeUndefined()
    expect(roleOf(users.member.id, teamId)).toBeUndefined()
  })

  test.each([OWNER, ADMIN, MEMBER, GUEST])(
    'remove-member of a %s by their own token is refused, not a way to leave',
    async (role) => {
      const { teamId, users } = seedTeam()

      const result = await callTool(users[role].id, 'remove-member', {
        slug: TEAM_SLUG,
        email: users[role].email,
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Leaving a workspace is not possible through MCP')
      expect(roleOf(users[role].id, teamId)).toBe(role)
    },
  )

  test.each([OWNER, ADMIN])(
    'change-member-role of the own role of a %s is refused',
    async (role) => {
      const { teamId, users } = seedTeam()

      const result = await callTool(users[role].id, 'change-member-role', {
        slug: TEAM_SLUG,
        email: users[role].email,
        role: MEMBER,
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(roleOf(users[role].id, teamId)).toBe(role)
    },
  )

  test.each(WRITE_CALLS)(
    '%s on the owner is refused and changes nothing',
    async (name, input) => {
      const { teamId, users } = seedTeam()

      const result = await callTool(users.admin.id, name, {
        ...input,
        email: users.owner.email,
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(roleOf(users.owner.id, teamId)).toBe(OWNER)
    },
  )

  test('change-member-role to owner is refused by the input schema', async () => {
    const { teamId, users } = seedTeam()

    const result = await callTool(users.owner.id, 'change-member-role', {
      ...CHANGE_INPUT,
      role: OWNER,
    })

    expect(result.isError).toBe(true)
    expect(roleOf(users.member.id, teamId)).toBe(MEMBER)
  })

  test.each(WRITE_CALLS)(
    '%s by a member is a tool error and changes nothing',
    async (name, input) => {
      const { teamId, users } = seedTeam()

      const result = await callTool(users.member.id, name, {
        ...input,
        email: users.guest.email,
      })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(roleOf(users.guest.id, teamId)).toBe(GUEST)
    },
  )

  test.each(
    WRITE_CALLS.flatMap(([name, input]) =>
      ['nobody@example.com', 'eve@example.com'].map(
        (email) => [name, email, input] as const,
      ),
    ),
  )('%s answers Member not found for %s', async (name, email, input) => {
    const { users } = seedTeam()

    join(addUser('Eve').id, seedTeam('other').teamId, MEMBER)

    const result = await callTool(users.owner.id, name, { ...input, email })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Member not found')
  })

  test.each(TOOL_CALLS)(
    '%s in a workspace of others is a tool error and changes nothing',
    async (name, input) => {
      const { teamId, users } = seedTeam()

      const stranger = addUser('Eve')

      const result = await callTool(stranger.id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')
      expect(roleOf(users.member.id, teamId)).toBe(MEMBER)
    },
  )

  test.each(TOOL_CALLS)('%s without its scope is refused', async (name, input) => {
    const { teamId, users } = seedTeam()

    const otherScope: AccessTokenScope =
      name === 'list-members' ? 'members:write' : 'members:read'

    await expect(
      callTool(users.owner.id, name, input, [otherScope]),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    expect(roleOf(users.member.id, teamId)).toBe(MEMBER)
  })
})
