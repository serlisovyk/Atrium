import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  projectResponseSchema,
  projectsResponseSchema,
  searchResponseSchema,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
  workspacesResponseSchema,
  type WorkspaceRole,
} from '@atrium/shared'
import { Prisma } from '@common/prisma'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { giveProjectIcon, giveWorkspaceIcon } from '@tests/support/seed/files'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, GUEST } = WORKSPACE_ROLE

let harness: TestApp
let bus: BusSpy
let seeded: ReturnType<typeof seedTeam>
let workspaceKey: string
let projectKey: string
let project: ReturnType<typeof addProject>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  fakeStorage.reset()
  bus = spyOnBus(harness.app)
  seeded = seedTeam()
  project = addProject(seeded.teamId, 'WEB', { name: 'Website' })
  addProject(seeded.teamId, 'APP', { name: 'Website app' })
  workspaceKey = giveWorkspaceIcon(seeded.teamId).key
  projectKey = giveProjectIcon(project).key
  addProjectGuest(project, seeded.users[GUEST].id)
})

afterAll(() => harness.app.close())

const signedIn = (role: WorkspaceRole = OWNER) =>
  harness.api.as(seeded.users[role].id)

const workspace = () => API_ROUTES.workspace(TEAM_SLUG)

const linkTo = (key: string) => expect.stringContaining(key)

describe('iconUrl of a workspace', () => {
  test('is a link in the list of the workspaces', async () => {
    const response = await signedIn().get(API_ROUTES.workspaces)

    const { workspaces } = workspacesResponseSchema.parse(response.body)

    expect(workspaces.map(({ iconUrl }) => iconUrl)).toEqual([linkTo(workspaceKey)])
  })

  test.each([OWNER, GUEST])('is a link for a %s who opens it', async (role) => {
    const response = await signedIn(role).get(workspace().root)

    const parsed = workspaceResponseSchema.parse(response.body)

    expect(parsed.workspace.iconUrl).toEqual(linkTo(workspaceKey))
    expect(response.text).not.toContain('iconFile')
  })

  test('is a link in the answer to a rename', async () => {
    const response = await signedIn().patch(workspace().root, { name: 'New' })

    const parsed = workspaceResponseSchema.parse(response.body)

    expect(parsed.workspace.iconUrl).toEqual(linkTo(workspaceKey))
  })

  test('is a link in the answer to a transfer', async () => {
    const response = await signedIn().post(workspace().transfer, {
      userId: seeded.users[ADMIN].id,
    })

    const parsed = workspaceResponseSchema.parse(response.body)

    expect(parsed.workspace.iconUrl).toEqual(linkTo(workspaceKey))
  })

  test('is null for a new workspace', async () => {
    const response = await signedIn().post(API_ROUTES.workspaces, { name: 'Other' })

    const parsed = workspaceResponseSchema.parse(response.body)

    expect(parsed.workspace.iconUrl).toBeNull()
  })
})

describe('iconUrl of a project', () => {
  test('is a link or null in the list, signed once', async () => {
    const signDownload = vi.spyOn(fakeStorage, 'signDownload')

    const response = await signedIn().get(workspace().projects)

    const { projects } = projectsResponseSchema.parse(response.body)

    expect(projects.map(({ iconUrl }) => iconUrl)).toEqual([
      linkTo(projectKey),
      null,
    ])
    expect(signDownload).toHaveBeenCalledOnce()
    expect(response.text).not.toContain('iconFile')
    signDownload.mockRestore()
  })

  test('is a link for a guest of the project', async () => {
    const response = await signedIn(GUEST).get(workspace().project('WEB').root)

    const parsed = projectResponseSchema.parse(response.body)

    expect(parsed.project.iconUrl).toEqual(linkTo(projectKey))
  })

  test.each([
    [
      'a rename',
      () => signedIn().patch(workspace().project('WEB').root, { name: 'N' }),
    ],
    ['an archive', () => signedIn().post(workspace().project('WEB').archive)],
    [
      'an archive and a restore',
      async () => {
        await signedIn().post(workspace().project('WEB').archive)

        return signedIn().post(workspace().project('WEB').restore)
      },
    ],
    [
      'an archive of an archived one',
      async () => {
        await signedIn().post(workspace().project('WEB').archive)

        return signedIn().post(workspace().project('WEB').archive)
      },
    ],
  ])('is a link in the answer to %s', async (_, call) => {
    const response = await call()

    const parsed = projectResponseSchema.parse(response.body)

    expect(parsed.project.iconUrl).toEqual(linkTo(projectKey))
  })

  test.each([
    [
      'an update',
      PROJECT_BUS_EVENT.UPDATED,
      () => signedIn().patch(workspace().project('WEB').root, { name: 'N' }),
    ],
    [
      'an archive',
      PROJECT_BUS_EVENT.ARCHIVED,
      () => signedIn().post(workspace().project('WEB').archive),
    ],
  ])('goes with the event of %s', async (_, name, call) => {
    await call()

    expect(bus.sent(name)).toEqual([
      expect.objectContaining({
        project: expect.objectContaining({ iconUrl: linkTo(projectKey) }),
      }),
    ])
    expect(JSON.stringify(bus.sent(name))).not.toContain('iconFile')
  })

  test('is null for a new project', async () => {
    const response = await signedIn().post(workspace().projects, {
      name: 'Other',
      key: 'OTH',
    })

    const parsed = projectResponseSchema.parse(response.body)

    expect(parsed.project.iconUrl).toBeNull()
  })

  test('goes with a project found by search', async () => {
    const rows = db.projects.map(({ id, key, name }) => ({
      id,
      key,
      name,
      isArchived: false,
    }))

    fakePrisma.$queryRaw.mockImplementation((query) => {
      const statement = query instanceof Prisma.Sql ? query.strings.join('') : ''

      const isProjectSearch = statement.includes('similarity(projects.name')

      return Promise.resolve(isProjectSearch ? rows : [])
    })

    const response = await signedIn().get(`${workspace().search}?searchTerm=Website`)

    const { projects } = searchResponseSchema.parse(response.body)

    expect(
      Object.fromEntries(projects.map(({ key, iconUrl }) => [key, iconUrl])),
    ).toEqual({ WEB: linkTo(projectKey), APP: null })
  })
})
