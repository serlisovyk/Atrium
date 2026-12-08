import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState, LoadError, Spinner } from '@atrium/ui'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { useProjectGroups } from '../../hooks'
import { CreateProjectButton } from '../create-project-button'
import { ProjectList } from '../project-list'
import styles from './projects-screen.module.css'

export function ProjectsScreen() {
  const { t } = useTranslation()

  const archiveId = useId()

  const { slug, role } = useWorkspace()

  const {
    activeProjects,
    archivedProjects,
    hasProjects,
    isEmpty,
    isPending,
    isFailed,
    refetch,
  } = useProjectGroups(slug)

  const isManager = MANAGER_ROLES.includes(role)
  const emptyDescription = isManager
    ? t('projects.empty.manager')
    : t('projects.empty.member')

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('projects.title')}</h1>
        {hasProjects && <CreateProjectButton />}
      </div>
      {isPending && <Spinner label={t('projects.loading')} />}
      {isFailed && (
        <LoadError
          message={t('projects.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      {isEmpty && (
        <EmptyState
          title={t('projects.empty.title')}
          description={emptyDescription}
          action={<CreateProjectButton />}
        />
      )}
      {activeProjects.length > 0 && (
        <ProjectList slug={slug} projects={activeProjects} />
      )}
      {archivedProjects.length > 0 && (
        <section aria-labelledby={archiveId} className={styles.archive}>
          <h2 id={archiveId} className={styles.archiveTitle}>
            {t('projects.archive')}
          </h2>
          <ProjectList slug={slug} projects={archivedProjects} />
        </section>
      )}
    </div>
  )
}
