import type { INestApplication } from '@nestjs/common'
import { InsufficientScopeError } from '@modelcontextprotocol/client'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { seedProject } from '@tests/support/domain/guest-project'
import {
  createProjectToolCaller,
  PROJECT_TOOL_INPUT,
  PROJECT_TOOL_SCOPES,
} from '@tests/support/domain/project-tools'
import {
  toolProjectResponseSchema,
  toolProjectsResponseSchema,
} from '@tests/support/domain/tool-answers'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { connectWithToken, textOf } from '@tests/support/http/mcp-client'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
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

async function listKeys(userId: string) {
  const result = await callTool(userId, 'list-projects', { slug: TEAM_SLUG })

  const { projects } = toolProjectsResponseSchema.parse(JSON.parse(textOf(result)))

  return projects.map(({ key }) => key)
}

const READ_CALLS = [
  ['list-projects', { slug: TEAM_SLUG }],
  ['get-project', PROJECT_TOOL_INPUT],
] as const

const WRITE_CALLS = [
  ['create-project', { slug: TEAM_SLUG, name: 'Mobile', key: 'MOB' }],
  ['update-project', { ...PROJECT_TOOL_INPUT, name: 'Renamed' }],
  ['archive-project', PROJECT_TOOL_INPUT],
  ['restore-project', PROJECT_TOOL_INPUT],
] as const

describe('MCP tools of projects', () => {
  test('lists the tools with their hints and none that deletes a project', async () => {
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
      'list-projects': { readOnlyHint: true },
      'get-project': { readOnlyHint: true },
      'archive-project': { destructiveHint: true },
      'create-project': { destructiveHint: false },
      'restore-project': { destructiveHint: false },
    })
    expect(hints['update-project']?.destructiveHint).toBeUndefined()
    expect(Object.keys(hints)).not.toContain('delete-project')

    await client.close()
  })

  test('list-projects answers the keys and the archived date', async () => {
    const { teamId, users } = seedProject()

    addProject(teamId, 'OLD', { archivedAt: new Date() })

    const result = await callTool(users.member.id, 'list-projects', {
      slug: TEAM_SLUG,
    })

    const { projects } = toolProjectsResponseSchema.parse(JSON.parse(textOf(result)))

    expect(
      projects.map(({ key, name, archivedAt }) => ({
        key,
        name,
        isArchived: archivedAt !== null,
      })),
    ).toEqual(
      expect.arrayContaining([
        { key: PROJECT_KEY, name: 'Website', isArchived: false },
        { key: 'OLD', name: 'Project OLD', isArchived: true },
      ]),
    )
  })

  test('a guest lists and opens only the projects they were added to', async () => {
    const { teamId, users, project } = seedProject()

    addProject(teamId, 'OPS')

    addProjectGuest(project, users.guest.id)

    expect(await listKeys(users.guest.id)).toEqual([PROJECT_KEY])

    const result = await callTool(users.guest.id, 'get-project', {
      slug: TEAM_SLUG,
      key: 'OPS',
    })

    expect(result.isError).toBe(true)
    expect(textOf(result)).toBe('Project not found')
  })

  test('get-project answers the project by its key', async () => {
    const { users, project } = seedProject()

    const result = await callTool(users.member.id, 'get-project', PROJECT_TOOL_INPUT)

    const { project: opened } = toolProjectResponseSchema.parse(
      JSON.parse(textOf(result)),
    )

    expect(opened).toMatchObject({ id: project.id, name: 'Website' })
  })

  test('create-project creates the project with its statuses', async () => {
    const { users } = seedTeam()

    const result = await callTool(users.admin.id, 'create-project', {
      slug: TEAM_SLUG,
      name: 'Mobile',
      key: 'MOB',
    })

    const { project } = toolProjectResponseSchema.parse(JSON.parse(textOf(result)))

    expect(project).toMatchObject({ key: 'MOB', name: 'Mobile', description: '' })
    expect(
      db.statuses.filter(({ projectId }) => projectId === project.id),
    ).not.toHaveLength(0)
  })

  test('create-project with a taken key is a tool error', async () => {
    const { users } = seedProject()

    const result = await callTool(users.owner.id, 'create-project', {
      slug: TEAM_SLUG,
      name: 'Other',
      key: PROJECT_KEY,
    })

    expect(result.isError).toBe(true)
    expect(db.projects).toHaveLength(1)
  })

  test('update-project changes the name and the description', async () => {
    const { users, project } = seedProject()

    await callTool(users.owner.id, 'update-project', {
      ...PROJECT_TOOL_INPUT,
      name: 'Shop',
      description: 'The new shop',
    })

    expect(db.projects).toEqual([
      expect.objectContaining({
        id: project.id,
        name: 'Shop',
        description: 'The new shop',
      }),
    ])
  })

  test.each([
    ['no change', PROJECT_TOOL_INPUT],
    ['an empty name', { ...PROJECT_TOOL_INPUT, name: ' ' }],
    ['a malformed key', { slug: TEAM_SLUG, key: 'web', name: 'Shop' }],
  ])(
    'update-project with %s is a tool error and saves nothing',
    async (_label, input) => {
      const { users, project } = seedProject()

      const result = await callTool(users.owner.id, 'update-project', input)

      expect(result.isError).toBe(true)
      expect(db.projects).toEqual([project])
    },
  )

  test('archive-project and restore-project set and clear the date', async () => {
    const { users } = seedProject()

    await callTool(users.owner.id, 'archive-project', PROJECT_TOOL_INPUT)

    expect(db.projects[0]?.archivedAt).toBeInstanceOf(Date)

    await callTool(users.owner.id, 'restore-project', PROJECT_TOOL_INPUT)

    expect(db.projects[0]?.archivedAt).toBeNull()
  })

  test.each(WRITE_CALLS)(
    '%s by a member is a tool error and changes nothing',
    async (name, input) => {
      const { users, project } = seedProject()

      const result = await callTool(users.member.id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Your role does not allow this')
      expect(db.projects).toEqual([project])
    },
  )

  test.each([...READ_CALLS, ...WRITE_CALLS])(
    '%s in a workspace of others is a tool error and changes nothing',
    async (name, input) => {
      const { project } = seedProject()

      const stranger = seedTeam('other').users.owner

      const result = await callTool(stranger.id, name, input)

      expect(result.isError).toBe(true)
      expect(textOf(result)).toBe('Workspace not found')
      expect(db.projects).toEqual([project])
    },
  )

  test.each(WRITE_CALLS)(
    '%s without projects:write is refused',
    async (name, input) => {
      const { users, project } = seedProject()

      await expect(
        callTool(users.owner.id, name, input, ['projects:read']),
      ).rejects.toBeInstanceOf(InsufficientScopeError)

      expect(db.projects).toEqual([project])
    },
  )

  test.each(READ_CALLS)(
    '%s without projects:read is refused',
    async (name, input) => {
      const { users } = seedProject()

      await expect(
        callTool(users.owner.id, name, input, ['projects:write']),
      ).rejects.toBeInstanceOf(InsufficientScopeError)
    },
  )
})
