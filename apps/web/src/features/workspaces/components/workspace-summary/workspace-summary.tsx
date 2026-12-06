import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { useWorkspace } from '../../hooks'
import styles from './workspace-summary.module.css'

export function WorkspaceSummary() {
  const { t } = useTranslation()

  const { name, role } = useWorkspace()

  return (
    <section aria-label={name} className={styles.summary}>
      <h2 className={styles.name}>{name}</h2>
      <p className={styles.role}>
        {t('workspaces.summary.role')}
        <Badge>{t(`roles.${role}`)}</Badge>
      </p>
    </section>
  )
}
