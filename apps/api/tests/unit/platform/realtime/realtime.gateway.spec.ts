import { describe, expect, test, vi } from 'vitest'
import { SOCKET_ERROR_CODE } from '@atrium/shared'
import type { RealtimeAuthService } from '@modules/platform/realtime/realtime-auth.service'
import { RealtimeGateway } from '@modules/platform/realtime/realtime.gateway'
import type { AuthSocket } from '@modules/platform/realtime/realtime.types'
import { toProjectRoom } from '@modules/platform/realtime/realtime.utils'
import type { ProjectAccessService } from '@modules/tracker/projects/access'

const PROJECT_ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

function createGateway() {
  const canSee = vi.fn().mockResolvedValue(true)

  const gateway = new RealtimeGateway(
    {} as never,
    {} as never,
    { canSee } as unknown as ProjectAccessService,
  )

  vi.spyOn(gateway, 'broadcastPresence').mockResolvedValue()

  return { gateway, canSee }
}

function createSocket(leave: () => Promise<void>, join = vi.fn()) {
  return {
    data: { user: { id: 'user-1' } },
    rooms: new Set([toProjectRoom(PROJECT_ID)]),
    join,
    leave,
  } as unknown as AuthSocket
}

describe('RealtimeGateway, the tasks of one socket', () => {
  test('runs the next task after one that failed', async () => {
    const { gateway } = createGateway()

    const join = vi.fn().mockResolvedValue(undefined)

    const socket = createSocket(
      () => Promise.reject(new Error('leave failed')),
      join,
    )

    const body = { projectId: PROJECT_ID }

    const left = gateway.leaveProject(socket, body)

    const joined = gateway.joinProject(socket, body)

    await expect(left).rejects.toThrow('leave failed')
    await expect(joined).resolves.toBeUndefined()
    expect(join).toHaveBeenCalledWith(toProjectRoom(PROJECT_ID))
  })

  test('says nothing to a socket that may not see the project, and does not let it in', async () => {
    const { gateway, canSee } = createGateway()

    canSee.mockResolvedValue(false)

    const join = vi.fn()

    const socket = createSocket(() => Promise.resolve(), join)

    await expect(
      gateway.joinProject(socket, { projectId: PROJECT_ID }),
    ).resolves.toBeUndefined()
    expect(join).not.toHaveBeenCalled()
  })
})

describe('RealtimeGateway, authentication', () => {
  test('answers a refused token with the unauthorized error', async () => {
    const authenticate = vi.fn().mockResolvedValue(null)

    const gateway = new RealtimeGateway(
      { authenticate } as unknown as RealtimeAuthService,
      {} as never,
      {} as never,
    )

    const use = vi.fn()

    gateway.afterInit({ use } as never)

    const next = vi.fn()

    const handler = use.mock.calls[0]?.[0] as (s: unknown, n: unknown) => void

    handler({ handshake: { auth: {} }, data: {} }, next)

    await vi.waitFor(() => expect(next).toHaveBeenCalled())

    expect(next.mock.calls[0]?.[0]).toMatchObject({
      data: { code: SOCKET_ERROR_CODE.UNAUTHORIZED },
    })
  })
})
