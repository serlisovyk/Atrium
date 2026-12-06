import { Form } from '@shared/forms'
import { PASSWORD_DEFAULT_VALUES, PASSWORD_FIELDS } from '../../constants'
import { useChangePasswordMutation } from '../../queries'
import { passwordFormSchema } from '../../schemas'
import type { PasswordFormProps } from '../../types'

export function PasswordForm({ onChanged }: PasswordFormProps) {
  const { changePassword } = useChangePasswordMutation()

  return (
    <Form
      schema={passwordFormSchema}
      defaultValues={PASSWORD_DEFAULT_VALUES}
      fields={PASSWORD_FIELDS}
      submitLabel="account.password.submit"
      onSubmit={({ currentPassword, newPassword }) =>
        changePassword({ currentPassword, newPassword })
      }
      onSuccess={onChanged}
    />
  )
}
