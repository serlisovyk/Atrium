import { useNavigate, useSearch } from '@tanstack/react-router'
import { loginRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import { LOGIN_DEFAULT_VALUES, LOGIN_FIELDS } from '../../constants'
import { useLoginMutation } from '../../hooks'
import { resolveRedirect } from '../../utils'

export function LoginForm() {
  const navigate = useNavigate()
  const { redirect } = useSearch({ strict: false })

  const { mutateAsync } = useLoginMutation()

  return (
    <Form
      schema={loginRequestSchema}
      defaultValues={LOGIN_DEFAULT_VALUES}
      fields={LOGIN_FIELDS}
      submitLabel="auth.login.submit"
      onSubmit={mutateAsync}
      onSuccess={() => navigate({ href: resolveRedirect(redirect), replace: true })}
    />
  )
}
