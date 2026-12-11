import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { AccountShortcutsPage } from '@pages/account-shortcuts-page'

export const Route = createFileRoute('/_account/account/shortcuts')({
  head: ({ matches }) =>
    getPageHead(matches, i18n.t('titles.shortcuts'), i18n.t('titles.account')),
  component: AccountShortcutsPage,
})
