import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import {
  NOTIFICATION_SETTINGS_GROUPS,
  NOTIFICATION_SETTINGS_SKELETON_ROWS,
} from '../../constants'
import { useIsAdminGroupVisible, useSetNotificationPreference } from '../../hooks'
import { useNotificationPreferencesQuery } from '../../queries'
import { NotificationSettingsGroup } from '../notification-settings-group'
import { NotificationSettingsSkeleton } from '../notification-settings-skeleton'
import styles from './notification-settings.module.css'

export function NotificationSettings() {
  const { t } = useTranslation()

  const { preferences, isPending, isError, refetch } =
    useNotificationPreferencesQuery()

  const isAdminGroupVisible = useIsAdminGroupVisible()

  const { setEnabled } = useSetNotificationPreference(preferences)

  const groups = NOTIFICATION_SETTINGS_GROUPS.filter(
    ({ isAdminOnly }) => !isAdminOnly || isAdminGroupVisible,
  )

  return (
    <>
      {isPending && (
        <SkeletonList
          label={t('notifications.settings.loading')}
          count={NOTIFICATION_SETTINGS_SKELETON_ROWS}
        >
          <NotificationSettingsSkeleton />
        </SkeletonList>
      )}
      {isError && (
        <LoadError
          message={t('notifications.settings.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {preferences && (
        <div className={styles.groups}>
          {groups.map((group) => (
            <NotificationSettingsGroup
              key={group.id}
              group={group}
              preferences={preferences}
              onChange={setEnabled}
            />
          ))}
        </div>
      )}
    </>
  )
}
