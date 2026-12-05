import type { FormFieldConfig } from '@shared/forms'
import type { PasswordFormValues, ProfileValues } from '../types'

export const PROFILE_FIELDS: readonly FormFieldConfig<ProfileValues>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'account.fields.name',
    autoComplete: 'name',
  },
]

export const PASSWORD_FIELDS: readonly FormFieldConfig<PasswordFormValues>[] = [
  {
    name: 'currentPassword',
    type: 'password',
    label: 'account.fields.currentPassword',
    autoComplete: 'current-password',
  },
  {
    name: 'newPassword',
    type: 'password',
    label: 'account.fields.newPassword',
    autoComplete: 'new-password',
  },
  {
    name: 'confirmPassword',
    type: 'password',
    label: 'account.fields.confirmPassword',
    autoComplete: 'new-password',
  },
]

export const PASSWORD_DEFAULT_VALUES: PasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}
