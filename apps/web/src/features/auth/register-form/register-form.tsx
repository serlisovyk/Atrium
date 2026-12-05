import { useTranslation } from 'react-i18next'
import { PASSWORD_MIN_LENGTH } from '@atrium/shared'
import { PasswordField, TextField } from '@atrium/ui'
import { useTranslateFieldError } from '@shared/forms'
import { AuthForm } from '../auth-form'
import { useRegisterForm } from '../hooks'

export function RegisterForm() {
  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const { register, errors, formError, isPending, submit } = useRegisterForm()

  return (
    <AuthForm
      submitLabel={t('auth.register.submit')}
      isPending={isPending}
      formError={formError}
      onSubmit={submit}
    >
      <TextField
        {...register('name')}
        autoComplete="name"
        label={t('auth.fields.name')}
        error={translateFieldError(errors.name?.message)}
      />
      <TextField
        {...register('email')}
        type="email"
        autoComplete="email"
        label={t('auth.fields.email')}
        error={translateFieldError(errors.email?.message)}
      />
      <PasswordField
        {...register('password')}
        autoComplete="new-password"
        label={t('auth.fields.password')}
        hint={t('auth.register.passwordHint', { min: PASSWORD_MIN_LENGTH })}
        showLabel={t('auth.fields.showPassword')}
        hideLabel={t('auth.fields.hidePassword')}
        error={translateFieldError(errors.password?.message)}
      />
    </AuthForm>
  )
}
