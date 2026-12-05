import { useTranslation } from 'react-i18next'
import { PasswordField, TextField } from '@atrium/ui'
import { useTranslateFieldError } from '@shared/forms'
import { AuthForm } from '../auth-form'
import { useLoginForm } from '../hooks'

export function LoginForm() {
  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const { register, errors, formError, isPending, submit } = useLoginForm()

  return (
    <AuthForm
      submitLabel={t('auth.login.submit')}
      isPending={isPending}
      formError={formError}
      onSubmit={submit}
    >
      <TextField
        {...register('email')}
        type="email"
        autoComplete="email"
        label={t('auth.fields.email')}
        error={translateFieldError(errors.email?.message)}
      />
      <PasswordField
        {...register('password')}
        autoComplete="current-password"
        label={t('auth.fields.password')}
        showLabel={t('auth.fields.showPassword')}
        hideLabel={t('auth.fields.hidePassword')}
        error={translateFieldError(errors.password?.message)}
      />
    </AuthForm>
  )
}
