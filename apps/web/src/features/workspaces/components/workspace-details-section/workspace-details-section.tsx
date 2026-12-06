import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { UpdateWorkspaceForm } from '../update-workspace-form'
import styles from './workspace-details-section.module.css'

export function WorkspaceDetailsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('workspaces.update.title')}
      </h2>
      <UpdateWorkspaceForm />
    </section>
  )
}
