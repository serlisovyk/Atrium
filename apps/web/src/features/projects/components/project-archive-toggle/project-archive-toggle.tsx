import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useProjectArchive } from '../../hooks'
import styles from './project-archive-toggle.module.css'

export function ProjectArchiveToggle() {
  const { t } = useTranslation()

  const { isArchived, isPending, isFailed, toggle } = useProjectArchive()

  const hint = isArchived
    ? t('projects.archiveSection.restoreHint')
    : t('projects.archiveSection.archiveHint')
  const label = isArchived
    ? t('projects.archiveSection.restore')
    : t('projects.archiveSection.archive')

  return (
    <div className={styles.toggle}>
      <p className={styles.hint}>{hint}</p>
      {isFailed && <p role="alert">{t('errors.form.GENERAL')}</p>}
      <Button variant="secondary" disabled={isPending} onClick={toggle}>
        {label}
      </Button>
    </div>
  )
}
