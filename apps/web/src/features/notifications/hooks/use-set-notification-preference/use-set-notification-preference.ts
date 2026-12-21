import { useTranslation } from 'react-i18next'
import type { NotificationPreference, NotificationType } from '@atrium/shared'
import { useShowToast } from '@shared/toast'
import { useSaveNotificationPreferencesMutation } from '../../queries'
import { patchNotificationPreference } from '../../utils'

export function useSetNotificationPreference(
  preferences: readonly NotificationPreference[] | undefined,
) {
  const { t } = useTranslation()

  const showToast = useShowToast()

  const { savePreferences } = useSaveNotificationPreferencesMutation()

  const setEnabled = (type: NotificationType, enabled: boolean) => {
    if (!preferences) return

    savePreferences(
      { items: patchNotificationPreference(preferences, type, enabled) },
      { onError: () => showToast(t('notifications.settings.saveError')) },
    )
  }

  return { setEnabled }
}
