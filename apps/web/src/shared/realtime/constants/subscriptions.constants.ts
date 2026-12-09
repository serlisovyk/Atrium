import { accessRevokedEventSchema, SOCKET_EVENT } from '@atrium/shared'
import type { AccessRevokedEvent } from '@atrium/shared'
import type { SocketSubscription } from '../types'

export const ACCESS_REVOKED_SUBSCRIPTIONS: readonly SocketSubscription<AccessRevokedEvent>[] =
  [{ name: SOCKET_EVENT.ACCESS_REVOKED, schema: accessRevokedEventSchema }]
