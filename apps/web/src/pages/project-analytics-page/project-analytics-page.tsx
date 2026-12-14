import { useTranslation } from 'react-i18next'
import { ProjectAnalytics } from '@features/analytics'
import { ProjectSubpageHeader, useProject } from '@features/projects'
import styles from './project-analytics-page.module.css'

export function ProjectAnalyticsPage() {
  const { t } = useTranslation()

  const { key } = useProject()

  return (
    <div className={styles.page}>
      <ProjectSubpageHeader title={t('analytics.title')} />
      <ProjectAnalytics projectKey={key} />
    </div>
  )
}
