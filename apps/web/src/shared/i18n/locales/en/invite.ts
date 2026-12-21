import type { LocaleShape } from '../../types'
import type { invite as ukInvite } from '../uk/invite'

export const invite = {
  title: 'Invitation to a workspace',
  loading: 'Checking the link',
  loadError: 'Could not check the link',
  role: 'Your role: {{role}}',
  join: 'Join',
  joinError: 'Could not join. Try again',
  guestHint: 'Log in or register to join',
} as const satisfies LocaleShape<typeof ukInvite>
