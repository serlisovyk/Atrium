import { NOTIFICATION_TYPE } from '@atrium/shared'

export const NOTIFICATION_TYPES = Object.values(NOTIFICATION_TYPE)

export const DISABLED_PREFERENCE_SELECT = { type: true } as const

export const DISABLED_PREFERENCE_USER_SELECT = { userId: true } as const
