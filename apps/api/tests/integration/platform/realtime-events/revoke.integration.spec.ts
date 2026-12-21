import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  accessRevokedEventSchema,
  projectEventSchema,
  projectResyncEventSchema,
  SOCKET_EVENT,
  taskChangedEventSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { API_ROUTES } from '@tests/support/http/api-routes'
import {
  ALL_EVENTS,
  createRealtimeHarness,
  next,
  receivesNothing,
  type Scene,
  waitUntilOutOfSharedRooms,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-revoke-integration.test')

const {
  registerUser,
  addMember,
  connect,
  joinWorkspace,
  joinProject,
  createProject,
  createScene,
  createTask,
} = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

describe('access revoked', () => {
  async function addMemberWithSockets(
    scene: Scene,
    role: 'member' | 'guest',
    target = harness.app,
  ) {
    const member = await addMember(scene.team, role)
    const personal = await connect(member, target)
    const workspaceSocket = await connect(member, target)
    const projectSocket = await connect(member, target)

    if (role === 'member') {
      await joinWorkspace(workspaceSocket, scene.team.id)
      await joinProject(projectSocket, scene.projectId)
    }

    return { member, personal, workspaceSocket, projectSocket }
  }

  test('a removed member leaves the workspace and project rooms on every instance and is told', async () => {
    const scene = await createScene()
    const { member, personal, workspaceSocket, projectSocket } =
      await addMemberWithSockets(scene, 'member', harness.secondApp)
    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).members(member.id))

    expect(response.status).toBe(204)
    expect(await revoked).toEqual({ workspaceId: scene.team.id, projectId: null })

    await waitUntilOutOfSharedRooms(harness.app, workspaceSocket)
    await waitUntilOutOfSharedRooms(harness.app, projectSocket)

    const quiet = Promise.all([
      receivesNothing(workspaceSocket, ...ALL_EVENTS),
      receivesNothing(projectSocket, ...ALL_EVENTS),
    ])

    await createProject(scene.team, 'AFT')
    await createTask(scene)

    expect(await quiet).toEqual([true, true])
  })

  test('a member who leaves is cut out too', async () => {
    const scene = await createScene()
    const { member, personal } = await addMemberWithSockets(scene, 'member')
    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    await harness.api
      .as(member)
      .delete(API_ROUTES.workspace(scene.team.slug).members('me'))

    expect((await revoked).projectId).toBeNull()
  })

  test('a member demoted to guest is cut out of the workspace and the project', async () => {
    const scene = await createScene()
    const { member, personal, projectSocket } = await addMemberWithSockets(
      scene,
      'member',
    )
    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .patch(API_ROUTES.workspace(scene.team.slug).members(member.id), {
        role: WORKSPACE_ROLE.GUEST,
      })

    expect(response.status).toBe(200)
    expect((await revoked).projectId).toBeNull()

    const quiet = receivesNothing(projectSocket, ...ALL_EVENTS)

    await createTask(scene)

    expect(await quiet).toBe(true)
  })

  test('a promotion revokes nothing', async () => {
    const scene = await createScene()
    const { member, personal, workspaceSocket } = await addMemberWithSockets(
      scene,
      'member',
    )
    const quiet = Promise.all([
      receivesNothing(personal, SOCKET_EVENT.ACCESS_REVOKED),
      receivesNothing(workspaceSocket, SOCKET_EVENT.ACCESS_REVOKED),
    ])

    await harness.api
      .as(scene.team.owner)
      .patch(API_ROUTES.workspace(scene.team.slug).members(member.id), {
        role: WORKSPACE_ROLE.ADMIN,
      })

    expect(await quiet).toEqual([true, true])

    const received = next(
      workspaceSocket,
      SOCKET_EVENT.PROJECT_CREATED,
      projectEventSchema,
    )

    await createProject(scene.team, 'PRM')

    expect((await received).project.key).toBe('PRM')
  })

  test('a guest removed from a project leaves that project room only', async () => {
    const scene = await createScene()
    const other = await createProject(scene.team, 'OTH')
    const guest = await addMember(scene.team, WORKSPACE_ROLE.GUEST)

    for (const key of [scene.key, 'OTH']) {
      await harness.api
        .as(scene.team.owner)
        .post(API_ROUTES.workspace(scene.team.slug).project(key).guests(), {
          userId: guest.id,
        })
    }

    const personal = await connect(guest)
    const ownSocket = await connect(guest)
    const otherSocket = await connect(guest)

    await joinProject(ownSocket, scene.projectId)
    await joinProject(otherSocket, other.id)

    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(
        API_ROUTES.workspace(scene.team.slug).project(scene.key).guests(guest.id),
      )

    expect(response.status).toBe(204)
    expect(await revoked).toEqual({
      workspaceId: scene.team.id,
      projectId: scene.projectId,
    })

    const quiet = receivesNothing(ownSocket, ...ALL_EVENTS)
    const stillIn = next(
      otherSocket,
      SOCKET_EVENT.TASK_CREATED,
      taskChangedEventSchema,
    )

    await createTask(scene)
    await harness.api
      .as(scene.team.owner)
      .post(API_ROUTES.workspace(scene.team.slug).project('OTH').tasks(), {
        title: 'Other',
      })

    expect(await quiet).toBe(true)
    expect((await stillIn).projectId).toBe(other.id)
  })

  test('removing an assignee from a project resyncs the room', async () => {
    const scene = await createScene()
    const member = await addMember(scene.team, WORKSPACE_ROLE.MEMBER)
    await createTask(scene, { assigneeId: member.id })
    const resync = next(
      scene.projectSocket,
      SOCKET_EVENT.PROJECT_RESYNC,
      projectResyncEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).members(member.id))

    expect((await resync).projectId).toBe(scene.projectId)
  })

  test('a deleted project takes everyone who saw it out of its room', async () => {
    const scene = await createScene()
    const { personal } = await addMemberWithSockets(scene, 'member')
    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).project(scene.key).root, {
        key: scene.key,
      })

    expect(await revoked).toEqual({
      workspaceId: scene.team.id,
      projectId: scene.projectId,
    })
  })

  test('a deleted workspace takes every member out of it', async () => {
    const scene = await createScene()
    const { personal } = await addMemberWithSockets(scene, 'member')
    const ownerPersonal = await connect(scene.team.owner)
    const revoked = next(
      personal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )
    const ownerRevoked = next(
      ownerPersonal,
      SOCKET_EVENT.ACCESS_REVOKED,
      accessRevokedEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).root, { name: 'Team' })

    expect(response.status).toBe(204)
    expect(await revoked).toEqual({ workspaceId: scene.team.id, projectId: null })
    expect((await ownerRevoked).projectId).toBeNull()
  })

  test('a stranger gets no notice', async () => {
    const scene = await createScene()
    const { member } = await addMemberWithSockets(scene, 'member')
    const stranger = await connect(await registerUser())
    const quiet = receivesNothing(
      stranger,
      ...ALL_EVENTS,
      SOCKET_EVENT.ACCESS_REVOKED,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(API_ROUTES.workspace(scene.team.slug).members(member.id))

    expect(await quiet).toBe(true)
  })
})
