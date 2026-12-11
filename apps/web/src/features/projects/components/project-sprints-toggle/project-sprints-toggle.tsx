import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useProjectSprints } from '../../hooks'
import styles from './project-sprints-toggle.module.css'

export function ProjectSprintsToggle() {
  const { t } = useTranslation()

  const { sprintsEnabled, isArchived, isPending, isFailed, toggle } =
    useProjectSprints()

  const hint = sprintsEnabled
    ? t('projects.sprintsSection.disableHint')
    : t('projects.sprintsSection.enableHint')
  const label = sprintsEnabled
    ? t('projects.sprintsSection.disable')
    : t('projects.sprintsSection.enable')

  return (
    <div className={styles.toggle}>
      <p className={styles.hint}>{hint}</p>
      {isFailed && <p role="alert">{t('errors.form.GENERAL')}</p>}
      <Button
        variant="secondary"
        disabled={isArchived || isPending}
        onClick={toggle}
      >
        {label}
      </Button>
    </div>
  )
}
