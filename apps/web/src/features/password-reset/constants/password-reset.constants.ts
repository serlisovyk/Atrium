import { PASSWORD_MIN_LENGTH } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { ResetPasswordFormValues } from '../types'

export const RESET_PASSWORD_FIELDS: readonly FormFieldConfig<ResetPasswordFormValues>[] =
  [
    {
      name: 'password',
      type: 'password',
      label: 'passwordReset.fields.password',
      hint: {
        key: 'auth.register.passwordHint',
        values: { min: PASSWORD_MIN_LENGTH },
      },
      autoComplete: 'new-password',
    },
    {
      name: 'confirmPassword',
      type: 'password',
      label: 'passwordReset.fields.confirmPassword',
      autoComplete: 'new-password',
    },
  ]

export const RESET_PASSWORD_DEFAULT_VALUES: ResetPasswordFormValues = {
  password: '',
  confirmPassword: '',
}
