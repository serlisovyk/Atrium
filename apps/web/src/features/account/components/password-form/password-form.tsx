import { Form } from '@shared/forms'
import { PASSWORD_DEFAULT_VALUES, PASSWORD_FIELDS } from '../../constants'
import { useChangePasswordMutation } from '../../hooks'
import { passwordFormSchema } from '../../schemas'
import type { PasswordFormProps } from '../../types'

export function PasswordForm({ onChanged }: PasswordFormProps) {
  const { mutateAsync } = useChangePasswordMutation()

  return (
    <Form
      schema={passwordFormSchema}
      defaultValues={PASSWORD_DEFAULT_VALUES}
      fields={PASSWORD_FIELDS}
      submitLabel="account.password.submit"
      onSubmit={({ currentPassword, newPassword }) =>
        mutateAsync({ currentPassword, newPassword })
      }
      onSuccess={onChanged}
    />
  )
}
