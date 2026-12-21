import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { AccountNotificationsPage } from '@pages/account-notifications-page'

export const Route = createFileRoute('/_account/account/notifications')({
  head: ({ matches }) =>
    getPageHead(
      matches,
      i18n.t('titles.notificationSettings'),
      i18n.t('titles.account'),
    ),
  component: AccountNotificationsPage,
})
