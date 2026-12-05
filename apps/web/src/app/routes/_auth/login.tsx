import { createFileRoute } from '@tanstack/react-router'
import { loginSearchSchema } from '@features/auth'
import { LoginPage } from '@pages/login-page'

export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearchSchema,
  component: LoginPage,
})
