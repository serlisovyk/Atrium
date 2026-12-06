import { useNavigate, useSearch } from '@tanstack/react-router'
import { registerRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import { REGISTER_DEFAULT_VALUES, REGISTER_FIELDS } from '../../constants'
import { useRegisterMutation } from '../../queries'
import { resolveRedirect } from '../../utils'

export function RegisterForm() {
  const navigate = useNavigate()

  const { redirect } = useSearch({ strict: false })

  const { register } = useRegisterMutation()

  return (
    <Form
      schema={registerRequestSchema}
      defaultValues={REGISTER_DEFAULT_VALUES}
      fields={REGISTER_FIELDS}
      submitLabel="auth.register.submit"
      onSubmit={register}
      onSuccess={() => navigate({ href: resolveRedirect(redirect), replace: true })}
    />
  )
}
