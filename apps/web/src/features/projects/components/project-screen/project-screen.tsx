import { Link, Outlet } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { PROJECT_VIEW } from '@shared/constants'
import { Backlog } from '@features/backlog'
import { Board, BoardSprintBar } from '@features/board'
import { ProjectViewSwitch, TaskList, useProjectView } from '@features/task-list'
import { SaveProjectButton } from '@features/saved'
import { CreateTaskButton } from '@features/tasks'
import { TimeReport } from '@features/time-report'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import { ArchivedBanner } from '../archived-banner'
import { ProjectAnalyticsLink } from '../project-analytics-link'
import { ProjectDescription } from '../project-description'
import { ProjectPresence } from '../project-presence'
import { ProjectSettingsLink } from '../project-settings-link'
import { ProjectTrashLink } from '../project-trash-link'
import styles from './project-screen.module.css'

export function ProjectScreen() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const project = useProject()

  const { name, key, description, archivedAt, sprintsEnabled } = project

  const { view } = useProjectView(sprintsEnabled)

  const isArchived = archivedAt !== null
  const isList = view === PROJECT_VIEW.LIST
  const isBacklog = view === PROJECT_VIEW.BACKLOG
  const isBoard = view === PROJECT_VIEW.BOARD
  const isTime = view === PROJECT_VIEW.TIME

  return (
    <div className={styles.screen} data-content-width="wide" data-fill={isBoard}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <Link to={ROUTES.PROJECTS} params={{ slug }} className={styles.back}>
            {t('projects.back')}
          </Link>
          <h1 className={styles.title}>{name}</h1>
          <Badge>{key}</Badge>
          {isArchived && <Badge>{t('projects.archive')}</Badge>}
          <SaveProjectButton project={project} />
          <ProjectDescription description={description} />
        </div>
        <div className={styles.actions}>
          <div className={styles.views}>
            <ProjectPresence />
            <ProjectViewSwitch hasBacklog={sprintsEnabled} />
          </div>
          <div className={styles.tools}>
            <ProjectAnalyticsLink />
            <ProjectSettingsLink />
            <ProjectTrashLink />
            {!isArchived && (
              <CreateTaskButton projectKey={key} hasSprints={sprintsEnabled} />
            )}
          </div>
        </div>
      </header>
      {isArchived && <ArchivedBanner />}
      {isList && <TaskList projectKey={key} hasSprints={sprintsEnabled} />}
      {isBacklog && <Backlog projectKey={key} isArchived={isArchived} />}
      {isTime && <TimeReport projectKey={key} hasSprints={sprintsEnabled} />}
      {isBoard && sprintsEnabled && (
        <BoardSprintBar projectKey={key} isArchived={isArchived} />
      )}
      {isBoard && (
        <Board
          projectKey={key}
          isArchived={isArchived}
          hasSprints={sprintsEnabled}
        />
      )}
      <Outlet />
    </div>
  )
}
