import { Link } from '@tanstack/react-router'
import { ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge, EmptyState, ICON_STROKE_WIDTH } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import { ArchivedBanner } from '../archived-banner'
import { ProjectSettingsLink } from '../project-settings-link'
import styles from './project-screen.module.css'

export function ProjectScreen() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { name, key, description, archivedAt } = useProject()

  const isArchived = archivedAt !== null

  return (
    <div className={styles.screen}>
      <Link to={ROUTES.PROJECTS} params={{ slug }} className={styles.back}>
        {t('projects.back')}
      </Link>
      <header className={styles.header}>
        <h1 className={styles.title}>{name}</h1>
        <Badge>{key}</Badge>
        {isArchived && <Badge>{t('projects.archive')}</Badge>}
        <ProjectSettingsLink />
      </header>
      {isArchived && <ArchivedBanner />}
      {description && <p className={styles.description}>{description}</p>}
      <EmptyState
        icon={<ListChecks strokeWidth={ICON_STROKE_WIDTH} />}
        title={t('projects.page.empty')}
      />
    </div>
  )
}
