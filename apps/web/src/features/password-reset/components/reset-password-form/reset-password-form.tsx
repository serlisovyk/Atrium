import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { Form } from '@shared/forms'
import {
  RESET_PASSWORD_DEFAULT_VALUES,
  RESET_PASSWORD_FIELDS,
} from '../../constants'
import { useResetPasswordMutation } from '../../queries'
import { resetPasswordFormSchema } from '../../schemas'
import type { ResetPasswordFormProps } from '../../types'

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const navigate = useNavigate()

  const { resetPassword } = useResetPasswordMutation(token)

  return (
    <Form
      schema={resetPasswordFormSchema}
      defaultValues={RESET_PASSWORD_DEFAULT_VALUES}
      fields={RESET_PASSWORD_FIELDS}
      submitLabel="passwordReset.submit"
      onSubmit={({ password }) => resetPassword({ password })}
      onSuccess={() =>
        navigate({ to: ROUTES.LOGIN, search: { reset: true }, replace: true })
      }
    />
  )
}
