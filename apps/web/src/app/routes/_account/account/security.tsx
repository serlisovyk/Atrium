import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { AccountSecurityPage } from '@pages/account-security-page'

export const Route = createFileRoute('/_account/account/security')({
  head: ({ matches }) =>
    getPageHead(matches, i18n.t('titles.security'), i18n.t('titles.account')),
  component: AccountSecurityPage,
})
