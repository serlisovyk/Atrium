import {
  PASSWORD_MIN_LENGTH,
  type DeleteAccountRequest,
  type LoginRequest,
  type OwnedWorkspacesDetails,
  type RegisterRequest,
} from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'

export const LOGIN_FIELDS: readonly FormFieldConfig<LoginRequest>[] = [
  {
    name: 'email',
    type: 'email',
    label: 'auth.fields.email',
    autoComplete: 'email',
  },
  {
    name: 'password',
    type: 'password',
    label: 'auth.fields.password',
    autoComplete: 'current-password',
  },
]

export const REGISTER_FIELDS: readonly FormFieldConfig<RegisterRequest>[] = [
  {
    name: 'name',
    type: 'text',
    label: 'auth.fields.name',
    autoComplete: 'name',
  },
  {
    name: 'email',
    type: 'email',
    label: 'auth.fields.email',
    autoComplete: 'email',
  },
  {
    name: 'password',
    type: 'password',
    label: 'auth.fields.password',
    hint: {
      key: 'auth.register.passwordHint',
      values: { min: PASSWORD_MIN_LENGTH },
    },
    autoComplete: 'new-password',
  },
]

export const LOGIN_DEFAULT_VALUES = { email: '', password: '' }

export const REGISTER_DEFAULT_VALUES = { name: '', email: '', password: '' }

export const REDIRECT_ORIGIN = 'http://redirect.invalid'

export const DELETE_ACCOUNT_FIELDS: readonly FormFieldConfig<DeleteAccountRequest>[] =
  [
    {
      name: 'currentPassword',
      type: 'password',
      label: 'auth.deleteAccount.fields.currentPassword',
      autoComplete: 'current-password',
    },
  ]

export const DELETE_ACCOUNT_DEFAULT_VALUES: DeleteAccountRequest = {
  currentPassword: '',
}

export const NO_OWNED_WORKSPACES: OwnedWorkspacesDetails['workspaces'] = []
