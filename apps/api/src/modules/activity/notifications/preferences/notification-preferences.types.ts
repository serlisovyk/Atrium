import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  DISABLED_PREFERENCE_SELECT,
  DISABLED_PREFERENCE_USER_SELECT,
} from './notification-preferences.constants'

export type DisabledPreferenceRow = Prisma.NotificationPreferenceGetPayload<
  SelectQuery<typeof DISABLED_PREFERENCE_SELECT>
>

export type DisabledPreferenceUserRow = Prisma.NotificationPreferenceGetPayload<
  SelectQuery<typeof DISABLED_PREFERENCE_USER_SELECT>
>
