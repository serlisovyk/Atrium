import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { AccountPage } from '@pages/account-page'

export const Route = createFileRoute('/_account/account/')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.account')),
  component: AccountPage,
})
