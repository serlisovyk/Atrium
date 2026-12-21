import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { AccountAccessTokensPage } from '@pages/account-access-tokens-page'

export const Route = createFileRoute('/_account/account/access-tokens')({
  head: ({ matches }) =>
    getPageHead(matches, i18n.t('titles.accessTokens'), i18n.t('titles.account')),
  component: AccountAccessTokensPage,
})
