import { useTranslation } from 'react-i18next'
import { Button, LoadError, SkeletonList } from '@atrium/ui'
import { NOTIFICATION_SKELETON_ROWS } from '../../constants'
import {
  useMarkAllNotificationsReadMutation,
  useNotificationsQuery,
} from '../../queries'
import type { NotificationsPanelProps } from '../../types'
import { NotificationItemSkeleton } from '../notification-item-skeleton'
import { NotificationList } from '../notification-list'
import styles from './notifications-panel.module.css'

export function NotificationsPanel({ unreadCount }: NotificationsPanelProps) {
  const { t } = useTranslation()

  const {
    notifications,
    hasMore,
    isLoadingMore,
    isPending,
    isError,
    loadMore,
    refetch,
  } = useNotificationsQuery()

  const {
    markAllRead,
    isPending: isMarkingAll,
    isError: isMarkAllError,
  } = useMarkAllNotificationsReadMutation()

  return (
    <>
      <div className={styles.header}>
        <h2 className={styles.title}>{t('notifications.title')}</h2>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            disabled={isMarkingAll}
            onClick={() => markAllRead()}
          >
            {t('notifications.markAll')}
          </Button>
        )}
      </div>
      {isMarkAllError && (
        <p role="alert" className={styles.message}>
          {t('notifications.markAllError')}
        </p>
      )}
      {isPending && (
        <SkeletonList
          label={t('notifications.loading')}
          count={NOTIFICATION_SKELETON_ROWS}
        >
          <NotificationItemSkeleton />
        </SkeletonList>
      )}
      {isError && (
        <LoadError
          message={t('notifications.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {notifications?.length === 0 && (
        <p className={styles.message}>{t('notifications.empty')}</p>
      )}
      {notifications && notifications.length > 0 && (
        <NotificationList notifications={notifications} />
      )}
      {hasMore && (
        <div className={styles.more}>
          <Button disabled={isLoadingMore} onClick={loadMore}>
            {t('notifications.showMore')}
          </Button>
        </div>
      )}
    </>
  )
}
