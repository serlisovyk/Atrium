import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { type AccessTokenScope } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { guestRows, seedProject } from '@tests/support/domain/guest-project'
import {
  createProjectToolCaller,
  PROJECT_TOOL_INPUT,
  PROJECT_TOOL_SCOPES,
} from '@tests/support/domain/project-tools'
import {
  toolProjectGuestResponseSchema,
  toolProjectGuestsResponseSchema,
} from '@tests/support/domain/tool-answers'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addUser } from '@tests/support/seed/users'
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

const GUEST_INPUT = { ...PROJECT_TOOL_INPUT, email: 'gus@example.com' }

const TOOL_CALLS = [
  ['list-project-guests', PROJECT_TOOL_INPUT],
  ['add-project-guest', GUEST_INPUT],
  ['remove-project-guest', GUEST_INPUT],
] as const

describe('MCP tools of project guests', () => {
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
      'list-project-guests': { readOnlyHint: true },
      'add-project-guest': { destructiveHint: false },
      'remove-project-guest': { destructiveHint: true },
    })

    await client.close()
  })

  test('list-project-guests answers the guests with their emails', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users.guest.id)

    const result = await callTool(
      users.admin.id,
      'list-project-guests',
      PROJECT_TOOL_INPUT,
    )

    const { guests } = toolProjectGuestsResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(guests.map(({ email }) => email)).toEqual([users.guest.email])
  })

  test('add-project-guest adds the guest named by email in any letter case', async () => {
    const { users } = seedProject()

    const result = await callTool(users.owner.id, 'add-project-guest', {
      ...PROJECT_TOOL_INPUT,
      email: ' Gus@Example.com ',
    })

    const { guest } = toolProjectGuestResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(guest.userId).toBe(users.guest.id)
    expect(guestRows()).toBe(1)
  })

  test.each([
    ['an email of no account', 'nobody@example.com'],
    ['an account outside the workspace', 'eve@example.com'],
  ])(
    'add-project-guest and remove-project-guest answer the same for %s',
    async (_label, email) => {
      const { users } = seedProject()

      addUser('Eve')

      for (const name of ['add-project-guest', 'remove-project-guest']) {
        const result = await callTool(users.owner.id, name, {
          ...PROJECT_TOOL_INPUT,
          email,
        })

        expect(result.isError).toBe(true)
        expect(textOf(result)).toBe('Member not found')
      }

      expect(guestRows()).toBe(0)
    },
  )

  test('add-project-guest of a member who is not a guest is a tool error', async () => {
    const { users } = seedProject()

    const result = await callTool(users.owner.id, 'add-project-guest', {
      ...PROJECT_TOOL_INPUT,
      email: users.member.email,
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe(
      'Only a guest of the workspace can be added to a project',
    )
    expect(guestRows()).toBe(0)
  })

  test('remove-project-guest removes the guest', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users.guest.id)

    const result = await callTool(
      users.owner.id,
      'remove-project-guest',
      GUEST_INPUT,
    )

    expect(result.isError).toBeUndefined()
    expect(guestRows()).toBe(0)
  })

  test('remove-project-guest of a guest not in the project is a tool error', async () => {
    const { users } = seedProject()

    const result = await callTool(
      users.owner.id,
      'remove-project-guest',
      GUEST_INPUT,
    )

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('The guest is not in the project')
  })

  test.each(TOOL_CALLS)(
    '%s of an unknown project is a tool error',
    async (name, input) => {
      const { users } = seedProject()

      const result = await callTool(users.owner.id, name, { ...input, key: 'OPS' })

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Project not found')
    },
  )

  test.each(TOOL_CALLS)(
    '%s by a member is a tool error and changes nothing',
    async (name, input) => {
      const { users, project } = seedProject()

      addProjectGuest(project, users.guest.id)

      const result = await callTool(users.member.id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(guestRows()).toBe(1)
    },
  )

  test.each(TOOL_CALLS)(
    '%s in a workspace of others is a tool error and changes nothing',
    async (name, input) => {
      const { users, project } = seedProject()

      addProjectGuest(project, users.guest.id)

      const stranger = seedTeam('other').users.owner

      const result = await callTool(stranger.id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')
      expect(guestRows()).toBe(1)
    },
  )

  test.each(TOOL_CALLS)('%s without its scope is refused', async (name, input) => {
    const { users, project } = seedProject()

    addProjectGuest(project, users.guest.id)

    const otherScope: AccessTokenScope =
      name === 'list-project-guests' ? 'projects:write' : 'projects:read'

    await expect(
      callTool(users.owner.id, name, input, [otherScope]),
    ).rejects.toBeInstanceOf(InsufficientScopeError)

    expect(guestRows()).toBe(1)
  })
})
