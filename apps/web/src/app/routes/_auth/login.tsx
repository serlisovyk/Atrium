import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { loginSearchSchema } from '@features/auth'
import { LoginPage } from '@pages/login-page'

export const Route = createFileRoute('/_auth/login')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.login')),
  validateSearch: loginSearchSchema,
  component: LoginPage,
})
