import { createFileRoute } from '@tanstack/react-router'
import { AccountSecurityPage } from '@pages/account-security-page'

export const Route = createFileRoute('/_account/account/security')({
  component: AccountSecurityPage,
})
