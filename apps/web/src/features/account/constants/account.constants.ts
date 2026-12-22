import { FILE_PURPOSE, FILE_RULES } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import type { FormFieldConfig } from '@shared/forms'
import { toMegabytes, type UploadTarget } from '@shared/upload'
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

export const AVATAR_UPLOAD_TARGET: UploadTarget = { purpose: FILE_PURPOSE.AVATAR }

export const AVATAR_ACCEPT = FILE_RULES[FILE_PURPOSE.AVATAR].mimeTypes.join(',')

export const AVATAR_SIZE_MAX = FILE_RULES[FILE_PURPOSE.AVATAR].sizeMax

export const AVATAR_SIZE_MAX_MB = toMegabytes(AVATAR_SIZE_MAX)

export const PEOPLE_QUERY_KEYS = [
  API_QUERY_KEYS.WORKSPACE_DATA,
  API_QUERY_KEYS.ADMIN_USERS,
  API_QUERY_KEYS.ACCOUNT_AUDIT,
]
