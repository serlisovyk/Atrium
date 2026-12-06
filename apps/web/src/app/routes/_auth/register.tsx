import { createFileRoute } from '@tanstack/react-router'
import { registerSearchSchema } from '@features/auth'
import { RegisterPage } from '@pages/register-page'

export const Route = createFileRoute('/_auth/register')({
  validateSearch: registerSearchSchema,
  component: RegisterPage,
})
