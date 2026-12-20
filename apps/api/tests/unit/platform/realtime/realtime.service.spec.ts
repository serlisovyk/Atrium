import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import type { RealtimeGateway } from '@modules/platform/realtime/realtime.gateway'
import { RealtimeService } from '@modules/platform/realtime/realtime.service'
import { toProjectRoom } from '@modules/platform/realtime/realtime.utils'
import { requestContextStorage } from '@shared/request-context/request-context.storage'

const PROJECT_ID = 'project-1'

const TAB_ID = 'tab-1'

function createService() {
  const emit = vi.fn()

  const to = vi.fn().mockReturnValue({ emit })

  const service = new RealtimeService({
    server: { to },
  } as unknown as RealtimeGateway)

  return { service, to, emit }
}

function inRequest<Result>(run: () => Result): Result {
  return requestContextStorage.run({ requestId: 'request-1', tabId: TAB_ID }, run)
}

describe('RealtimeService, the project room', () => {
  test('tags an event with the tab of the request', () => {
    const { service, to, emit } = createService()

    inRequest(() => {
      service.publishResync(PROJECT_ID)
    })

    expect(to).toHaveBeenCalledWith(toProjectRoom(PROJECT_ID))
    expect(emit).toHaveBeenCalledWith(SOCKET_EVENT.PROJECT_RESYNC, {
      originId: TAB_ID,
      projectId: PROJECT_ID,
    })
  })

  test('tags an event with no origin outside a request', () => {
    const { service, emit } = createService()

    service.publishToProject(PROJECT_ID, SOCKET_EVENT.PROJECT_RESYNC, {
      projectId: PROJECT_ID,
    })

    expect(emit).toHaveBeenCalledWith(SOCKET_EVENT.PROJECT_RESYNC, {
      originId: null,
      projectId: PROJECT_ID,
    })
  })

  test('takes the origin that the caller gives over the tab of the request', () => {
    const { service, emit } = createService()

    inRequest(() => {
      service.publishToProject(
        PROJECT_ID,
        SOCKET_EVENT.PROJECT_RESYNC,
        { projectId: PROJECT_ID },
        null,
      )
    })

    expect(emit).toHaveBeenCalledWith(SOCKET_EVENT.PROJECT_RESYNC, {
      originId: null,
      projectId: PROJECT_ID,
    })
  })

  test('has no untyped send to a project or a workspace room', () => {
    const { service, to } = createService()

    // @ts-expect-error the low-level send to a project room is private
    service.toProject(PROJECT_ID, SOCKET_EVENT.PROJECT_RESYNC, {})

    // @ts-expect-error the low-level send to a workspace room is private
    service.toWorkspace(PROJECT_ID, SOCKET_EVENT.PROJECT_RESYNC, {})

    expect(to).toHaveBeenCalledTimes(2)
  })
})
