import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { registerSearchSchema } from '@features/auth'
import { RegisterPage } from '@pages/register-page'

export const Route = createFileRoute('/_auth/register')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.register')),
  validateSearch: registerSearchSchema,
  component: RegisterPage,
})
