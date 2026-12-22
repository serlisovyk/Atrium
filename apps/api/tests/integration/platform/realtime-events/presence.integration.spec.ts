import type { Socket } from 'socket.io-client'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  projectPresenceEventSchema,
  SOCKET_EVENT,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { USER_NAME } from '@tests/support/constants'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  createRealtimeHarness,
  receivesNothing,
  WAIT_MS,
  routesOf,
} from '@tests/support/realtime/harness'

const { PROJECT_PRESENCE, LEAVE_PROJECT } = SOCKET_EVENT

const DISCONNECT_DELAY_MS = 2000

const IMMEDIATE_MS = 1000

const harness = createRealtimeHarness('@realtime-presence-integration.test')

const { registerUser, addMember, connect, joinProject, createProject, createScene } =
  harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

function untilPresent(
  socket: Socket,
  projectId: string,
  expectedIds: readonly string[],
  waitMs = WAIT_MS,
): Promise<void> {
  const wanted = [...expectedIds].sort().join()
  const seen: string[] = []

  function listener(payload: unknown) {
    const event = projectPresenceEventSchema.parse(payload)

    if (event.projectId !== projectId) return

    seen.push(
      event.users
        .map(({ id }) => id)
        .sort()
        .join(),
    )
  }

  socket.on(PROJECT_PRESENCE, listener)

  return vi
    .waitFor(() => expect(seen).toContain(wanted), { timeout: waitMs })
    .finally(() => socket.off(PROJECT_PRESENCE, listener))
}

function leaveProject(socket: Socket, projectId: string) {
  socket.emit(LEAVE_PROJECT, { projectId })
}

describe('project presence', () => {
  test('a tab that joins gets the list with itself in it, named', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member)

    const received = new Promise<unknown>((resolve) => {
      socket.once(PROJECT_PRESENCE, resolve)
    })

    await joinProject(socket, scene.projectId)

    const event = projectPresenceEventSchema.parse(await received)

    expect(event.projectId).toBe(scene.projectId)
    expect(event.users).toEqual(
      expect.arrayContaining([{ id: member.id, name: USER_NAME, avatarUrl: null }]),
    )
    expect(event.users).toHaveLength(2)
  })

  test('the people already there learn about a new tab', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member)

    const presenceUpdate = untilPresent(scene.projectSocket, scene.projectId, [
      scene.team.owner.id,
      member.id,
    ])

    await joinProject(socket, scene.projectId)

    await presenceUpdate
  })

  test('two tabs of one person are one entry', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const first = await connect(member)
    const second = await connect(member, harness.secondApp)

    await joinProject(first, scene.projectId)

    const presenceUpdate = untilPresent(scene.projectSocket, scene.projectId, [
      scene.team.owner.id,
      member.id,
    ])

    await joinProject(second, scene.projectId)
    await presenceUpdate

    const unchanged = untilPresent(
      scene.projectSocket,
      scene.projectId,
      [scene.team.owner.id, member.id],
      DISCONNECT_DELAY_MS + WAIT_MS,
    )

    first.disconnect()

    await unchanged
  })

  test('a person stays while one of their tabs is still in the room', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const first = await connect(member)
    const second = await connect(member)

    await joinProject(first, scene.projectId)
    await joinProject(second, scene.projectId)

    const quiet = untilPresent(scene.projectSocket, scene.projectId, [
      scene.team.owner.id,
    ])

    leaveProject(first, scene.projectId)

    await expect(quiet).rejects.toThrow('to include')
  })

  test('the last tab that leaves takes the person out', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member)

    await joinProject(socket, scene.projectId)

    const presenceUpdate = untilPresent(
      scene.projectSocket,
      scene.projectId,
      [scene.team.owner.id],
      IMMEDIATE_MS,
    )

    leaveProject(socket, scene.projectId)

    await presenceUpdate
  })

  test('a closed tab takes the person out, on any instance', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member, harness.secondApp)

    await joinProject(socket, scene.projectId)

    const presenceUpdate = untilPresent(
      scene.projectSocket,
      scene.projectId,
      [scene.team.owner.id],
      DISCONNECT_DELAY_MS + WAIT_MS,
    )
    const startedAt = Date.now()

    socket.disconnect()

    await presenceUpdate

    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(DISCONNECT_DELAY_MS - 200)
  })

  test('a person who comes back within the delay is never seen leaving', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const before = await connect(member)

    await joinProject(before, scene.projectId)

    const lists: string[][] = []

    scene.projectSocket.on(PROJECT_PRESENCE, (payload: unknown) => {
      const { users } = projectPresenceEventSchema.parse(payload)

      lists.push(users.map(({ id }) => id))
    })

    const leaver = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const leaverSocket = await connect(leaver)

    await joinProject(leaverSocket, scene.projectId)

    await vi.waitFor(() => expect(lists.at(-1)).toContain(leaver.id), {
      timeout: WAIT_MS,
    })

    before.disconnect()
    await joinProject(await connect(member, harness.secondApp), scene.projectId)

    leaverSocket.disconnect()

    await vi.waitFor(() => expect(lists.at(-1)).not.toContain(leaver.id), {
      timeout: DISCONNECT_DELAY_MS + WAIT_MS,
    })

    expect(lists.length).toBeGreaterThan(0)
    expect(lists.every((ids) => ids.includes(member.id))).toBe(true)
  })

  test('a closed tab is not announced before the delay has passed', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member)

    const joined = untilPresent(scene.projectSocket, scene.projectId, [
      scene.team.owner.id,
      member.id,
    ])

    await joinProject(socket, scene.projectId)
    await joined

    const quiet = receivesNothing(scene.projectSocket, PROJECT_PRESENCE)

    socket.disconnect()

    expect(await quiet).toBe(true)
  })

  test('a leave without a join sends nothing', async () => {
    const scene = await createScene()
    const stranger = await connect(await registerUser())

    const quiet = receivesNothing(scene.projectSocket, PROJECT_PRESENCE)

    leaveProject(stranger, scene.projectId)

    expect(await quiet).toBe(true)
  })

  test('a guest of the project sees the others and is seen', async () => {
    const scene = await createScene()
    const guest = await addMember(scene.team, WORKSPACE_ROLE.GUEST)

    await harness.api
      .as(scene.team.owner)
      .post(API_ROUTES.workspace(scene.team.slug).project(scene.key).guests(), {
        userId: guest.id,
      })

    const socket = await connect(guest)

    const seenByGuest = untilPresent(socket, scene.projectId, [
      scene.team.owner.id,
      guest.id,
    ])
    const seenByOwner = untilPresent(scene.projectSocket, scene.projectId, [
      scene.team.owner.id,
      guest.id,
    ])

    await joinProject(socket, scene.projectId)

    await Promise.all([seenByGuest, seenByOwner])
  })

  test('the list reaches no other room and nobody without access', async () => {
    const scene = await createScene()
    const otherScene = await createScene()
    const outsider = await connect(await registerUser())
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member)
    const sameWorkspaceOtherProject = await createProject(scene.team, 'OTH')
    const elsewhere = await connect(scene.team.owner)

    const elsewhereJoined = untilPresent(elsewhere, sameWorkspaceOtherProject.id, [
      scene.team.owner.id,
    ])

    await joinProject(elsewhere, sameWorkspaceOtherProject.id)
    await elsewhereJoined

    const quiet = Promise.all([
      receivesNothing(otherScene.projectSocket, PROJECT_PRESENCE),
      receivesNothing(otherScene.workspaceSocket, PROJECT_PRESENCE),
      receivesNothing(scene.workspaceSocket, PROJECT_PRESENCE),
      receivesNothing(elsewhere, PROJECT_PRESENCE),
      receivesNothing(outsider, PROJECT_PRESENCE),
    ])

    expect(await harness.isProjectRefused(outsider, scene.projectId)).toBe(true)
    await joinProject(socket, scene.projectId)
    leaveProject(socket, scene.projectId)

    expect(await quiet).toEqual([true, true, true, true, true])
  })

  test('a member who is removed from the workspace leaves the list', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member, harness.secondApp)

    await joinProject(socket, scene.projectId)

    const presenceUpdate = untilPresent(
      scene.projectSocket,
      scene.projectId,
      [scene.team.owner.id],
      IMMEDIATE_MS,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).members(member.id))

    await presenceUpdate
  })

  test('a guest who is taken out of the project leaves its list', async () => {
    const scene = await createScene()
    const guest = await addMember(scene.team, WORKSPACE_ROLE.GUEST)
    const guests = routesOf(scene).guests

    await harness.api.as(scene.team.owner).post(guests(), {
      userId: guest.id,
    })

    const socket = await connect(guest)

    await joinProject(socket, scene.projectId)

    const presenceUpdate = untilPresent(
      scene.projectSocket,
      scene.projectId,
      [scene.team.owner.id],
      IMMEDIATE_MS,
    )

    await harness.api.as(scene.team.owner).delete(guests(guest.id))

    await presenceUpdate
  })
})
