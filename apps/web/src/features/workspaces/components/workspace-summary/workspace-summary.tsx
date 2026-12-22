import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { PictureIcon } from '@shared/components/picture-icon'
import { useWorkspace } from '../../hooks'
import styles from './workspace-summary.module.css'

export function WorkspaceSummary() {
  const { t } = useTranslation()

  const { id, name, role, iconUrl } = useWorkspace()

  return (
    <section aria-label={name} className={styles.summary}>
      <div className={styles.heading}>
        {iconUrl && <PictureIcon id={id} name={name} src={iconUrl} size="md" />}
        <h2 className={styles.name}>{name}</h2>
      </div>
      <p className={styles.role}>
        {t('workspaces.summary.role')}
        <Badge>{t(`roles.${role}`)}</Badge>
      </p>
    </section>
  )
}
