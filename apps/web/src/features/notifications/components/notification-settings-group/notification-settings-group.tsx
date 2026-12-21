import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Switch } from '@atrium/ui'
import type { NotificationSettingsGroupProps } from '../../types'
import styles from './notification-settings-group.module.css'

export function NotificationSettingsGroup(props: NotificationSettingsGroupProps) {
  const { group, preferences, onChange } = props

  const { t } = useTranslation()

  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className={styles.group}>
      <h2 id={titleId} className={styles.title}>
        {t(`notifications.settings.groups.${group.id}`)}
      </h2>
      <ul className={styles.list}>
        {group.types.map((type) => {
          const preference = preferences.find((item) => item.type === type)

          if (!preference) return null

          return (
            <li key={type}>
              <Switch
                label={t(`notifications.settings.types.${type}.label`)}
                description={t(`notifications.settings.types.${type}.hint`)}
                isChecked={preference.enabled}
                onChange={(enabled) => onChange(type, enabled)}
              />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
