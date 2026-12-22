import type { LocaleShape } from '../../types'
import type { account as ukAccount } from '../uk/account'

export const account = {
  loading: 'Loading',
  loadError: 'Could not load the profile',
  profile: {
    title: 'Profile',
    submit: 'Save',
  },
  avatar: {
    change: 'Change',
    changeLabel: 'Change avatar',
    remove: 'Remove',
    removeLabel: 'Remove avatar',
    drop: 'Choose a picture or drop it here',
    limits: 'PNG, JPEG or WebP, up to {{size}} MB',
    removeTitle: 'Remove the avatar?',
    removeDescription: 'Your initials will show instead of the picture.',
  },
  password: {
    title: 'Password',
    submit: 'Change password',
    changed: 'Password changed. Your other devices were logged out.',
  },
  fields: {
    name: 'Name',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmPassword: 'Repeat the new password',
  },
} as const satisfies LocaleShape<typeof ukAccount>
