import type { LocaleShape } from '../../types'
import type { roles as ukRoles } from '../uk/roles'

export const roles = {
  owner: 'Owner',
  admin: 'Admin',
  member: 'Member',
  guest: 'Guest',
} as const satisfies LocaleShape<typeof ukRoles>
