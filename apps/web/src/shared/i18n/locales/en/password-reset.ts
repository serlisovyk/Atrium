import type { LocaleShape } from '../../types'
import type { passwordReset as ukPasswordReset } from '../uk/password-reset'

export const passwordReset = {
  title: 'New password',
  submit: 'Save password',
  loading: 'Checking the link',
  loadError: 'Could not check the link',
  fields: {
    password: 'New password',
    confirmPassword: 'Repeat the new password',
  },
} as const satisfies LocaleShape<typeof ukPasswordReset>
