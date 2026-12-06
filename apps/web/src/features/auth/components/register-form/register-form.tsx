import { useNavigate } from '@tanstack/react-router'
import { registerRequestSchema } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { Form } from '@shared/forms'
import { REGISTER_DEFAULT_VALUES, REGISTER_FIELDS } from '../../constants'
import { useRegisterMutation } from '../../hooks'

export function RegisterForm() {
  const navigate = useNavigate()

  const { mutateAsync } = useRegisterMutation()

  return (
    <Form
      schema={registerRequestSchema}
      defaultValues={REGISTER_DEFAULT_VALUES}
      fields={REGISTER_FIELDS}
      submitLabel="auth.register.submit"
      onSubmit={mutateAsync}
      onSuccess={() => navigate({ to: ROUTES.HOME, replace: true })}
    />
  )
}
