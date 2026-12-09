import {
  accessRevokedEventSchema,
  projectPresenceEventSchema,
  SOCKET_EVENT,
} from '@atrium/shared'
import type { AccessRevokedEvent, ProjectPresenceEvent } from '@atrium/shared'
import type { SocketSubscription } from '../types'

export const PROJECT_PRESENCE_SUBSCRIPTIONS: readonly SocketSubscription<ProjectPresenceEvent>[] =
  [{ name: SOCKET_EVENT.PROJECT_PRESENCE, schema: projectPresenceEventSchema }]

export const ACCESS_REVOKED_SUBSCRIPTIONS: readonly SocketSubscription<AccessRevokedEvent>[] =
  [{ name: SOCKET_EVENT.ACCESS_REVOKED, schema: accessRevokedEventSchema }]
