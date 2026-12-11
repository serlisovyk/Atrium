import { Link, Outlet } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { Board } from '@features/board'
import {
  PROJECT_VIEW,
  ProjectViewSwitch,
  TaskList,
  useProjectView,
} from '@features/task-list'
import { CreateTaskButton } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import { ArchivedBanner } from '../archived-banner'
import { ProjectPresence } from '../project-presence'
import { ProjectSettingsLink } from '../project-settings-link'
import styles from './project-screen.module.css'

export function ProjectScreen() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { name, key, description, archivedAt, sprintsEnabled } = useProject()

  const { view } = useProjectView()

  const isArchived = archivedAt !== null
  const isList = view === PROJECT_VIEW.LIST

  return (
    <div className={styles.screen} data-content-width="wide">
      <Link to={ROUTES.PROJECTS} params={{ slug }} className={styles.back}>
        {t('projects.back')}
      </Link>
      <header className={styles.header}>
        <h1 className={styles.title}>{name}</h1>
        <Badge>{key}</Badge>
        {isArchived && <Badge>{t('projects.archive')}</Badge>}
        <div className={styles.actions}>
          <ProjectViewSwitch />
          <ProjectPresence />
          <ProjectSettingsLink />
          {!isArchived && <CreateTaskButton projectKey={key} />}
        </div>
      </header>
      {isArchived && <ArchivedBanner />}
      {description && <p className={styles.description}>{description}</p>}
      {isList && <TaskList projectKey={key} hasSprints={sprintsEnabled} />}
      {!isList && <Board projectKey={key} isArchived={isArchived} />}
      <Outlet />
    </div>
  )
}
