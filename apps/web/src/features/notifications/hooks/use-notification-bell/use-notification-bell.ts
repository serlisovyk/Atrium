import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { usePopoverPanel } from '@shared/hooks'
import { NOTIFICATION_ROW_SELECTOR } from '../../constants'
import { useUnreadCountQuery } from '../../queries'
import { useNotificationsRealtime } from '../use-notifications-realtime'

export function useNotificationBell() {
  const { t } = useTranslation()

  useNotificationsRealtime()

  const { count } = useUnreadCountQuery()

  const { panelRef, ...panel } = usePopoverPanel()

  const unreadCount = count ?? 0

  const label =
    unreadCount > 0
      ? t('notifications.bell.unread', { count: unreadCount })
      : t('notifications.bell.label')

  const handlePanelClick = (event: MouseEvent<HTMLDivElement>) => {
    const isRow =
      event.target instanceof Element &&
      event.target.closest(NOTIFICATION_ROW_SELECTOR) !== null

    if (isRow) panelRef.current?.hidePopover()
  }

  return { ...panel, panelRef, unreadCount, label, handlePanelClick }
}
