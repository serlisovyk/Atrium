import { type INestApplication } from '@nestjs/common'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  createRealtimeHarness,
  DELETED,
} from '@tests/support/domain/realtime-sockets'
import type { ApiClient } from '@tests/support/http/api-client'
import { addGuest, createProject } from '@tests/support/integration/tracker'

const EMAIL_DOMAIN = '@realtime-rooms-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const {
  registerUser,
  createTeam,
  addMember,
  deleteTestData,
  connect,
  receive,
  receivesNothing,
  joinWorkspace,
  joinProject,
  isRefused,
  isWorkspaceRefused,
  isProjectRefused,
  disconnectSockets,
} = createRealtimeHarness(
  () => app,
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterEach(() => {
  vi.restoreAllMocks()
  disconnectSockets()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('joining a workspace room', () => {
  test('lets a member in and delivers what is sent to the workspace', async () => {
    const team = await createTeam()
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member.token)
    const outsider = await connect((await registerUser()).token)

    await joinWorkspace(socket, team)

    const received = receive(socket, SOCKET_EVENT.PROJECT_DELETED)
    app
      .get(RealtimeService)
      .publishToWorkspace(team.id, SOCKET_EVENT.PROJECT_DELETED, DELETED)

    await expect(received).resolves.toEqual({ originId: null, ...DELETED })
    expect(await receivesNothing(outsider, SOCKET_EVENT.PROJECT_DELETED)).toBe(true)
  })

  test('refuses a user who is not in the workspace', async () => {
    const team = await createTeam()
    const stranger = await connect((await registerUser()).token)

    expect(await isWorkspaceRefused(stranger, team)).toBe(true)

    app
      .get(RealtimeService)
      .publishToWorkspace(team.id, SOCKET_EVENT.PROJECT_DELETED, DELETED)

    expect(await receivesNothing(stranger, SOCKET_EVENT.PROJECT_DELETED)).toBe(true)
  })

  test('refuses a guest of the workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)
    const socket = await connect(guest.token)

    expect(await isWorkspaceRefused(socket, team)).toBe(true)
  })

  test.each([
    ['an unknown workspace', { workspaceId: crypto.randomUUID() }],
    ['a slug instead of an id', { workspaceId: 'acme' }],
    ['no payload', undefined],
    ['a payload that is not an object', 'text'],
  ])('refuses %s without saying more', async (_name, payload) => {
    const socket = await connect((await registerUser()).token)

    expect(await isRefused(socket, SOCKET_EVENT.JOIN_WORKSPACE, payload)).toBe(true)
  })
})

describe('joining a project room', () => {
  test('lets the owner into their project and delivers its events', async () => {
    const team = await createTeam()
    const project = await createProject(api, team, 'ONE')
    const socket = await connect(team.owner.token)

    await joinProject(socket, project.id)

    const received = receive(socket, SOCKET_EVENT.PROJECT_RESYNC)
    app.get(RealtimeService).publishResync(project.id)

    await expect(received).resolves.toEqual({
      originId: null,
      projectId: project.id,
    })
  })

  test('lets a member into any project of their workspace', async () => {
    const team = await createTeam()
    const project = await createProject(api, team, 'TWO')
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member.token)

    await joinProject(socket, project.id)
  })

  test('refuses a project of another workspace', async () => {
    const team = await createTeam()
    const project = await createProject(api, team, 'TRE')
    const otherTeam = await createTeam()
    const socket = await connect(otherTeam.owner.token)

    expect(await isProjectRefused(socket, project.id)).toBe(true)

    app.get(RealtimeService).publishResync(project.id)

    expect(await receivesNothing(socket, SOCKET_EVENT.PROJECT_RESYNC)).toBe(true)
  })

  test('lets a guest into their project only', async () => {
    const team = await createTeam()
    const own = await createProject(api, team, 'OWN')
    const other = await createProject(api, team, 'OTH')
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)
    await addGuest(api, team, guest, 'OWN')
    const socket = await connect(guest.token)

    expect(await isProjectRefused(socket, other.id)).toBe(true)
    await joinProject(socket, own.id)
  })

  test.each([
    ['an unknown project', { projectId: crypto.randomUUID() }],
    ['a key instead of an id', { projectId: 'ONE' }],
    ['a workspace id as the key', { workspaceId: crypto.randomUUID() }],
    ['no payload', undefined],
  ])('refuses %s without saying more', async (_name, payload) => {
    const socket = await connect((await registerUser()).token)

    expect(await isRefused(socket, SOCKET_EVENT.JOIN_PROJECT, payload)).toBe(true)
  })
})
