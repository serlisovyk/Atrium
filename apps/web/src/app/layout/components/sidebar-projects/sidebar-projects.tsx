import { useParams } from '@tanstack/react-router'
import { FolderKanban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import type { SidebarProjectsProps } from '@app/types'
import { ROUTES } from '@shared/config'
import { useProjectGroups } from '@features/projects'
import { SIDEBAR_PROJECTS_LIMIT } from '../../constants'
import { getVisibleProjects } from '../../utils'
import { SidebarLink } from '../sidebar-link'
import { SidebarProjectLink } from '../sidebar-project-link'
import { SidebarProjectsAll } from '../sidebar-projects-all'

export function SidebarProjects({ slug, isCollapsed }: SidebarProjectsProps) {
  const { t } = useTranslation()

  const { activeProjects, isFailed, refetch } = useProjectGroups(slug)

  const openKey = useParams({ strict: false, select: ({ key }) => key })

  const visibleProjects = getVisibleProjects(activeProjects, openKey)

  const hasError = isFailed && !isCollapsed
  const hasMore = activeProjects.length > SIDEBAR_PROJECTS_LIMIT

  return (
    <>
      <SidebarLink
        to={ROUTES.PROJECTS}
        slug={slug}
        labelKey="shell.nav.projects"
        shortcutId="goProjects"
        icon={FolderKanban}
        isCollapsed={isCollapsed}
        isExact
      />
      {hasError && (
        <li>
          <LoadError
            message={t('projects.loadError')}
            retryLabel={t('common.retry')}
            onRetry={() => void refetch()}
          />
        </li>
      )}
      {!isCollapsed &&
        visibleProjects.map((project) => (
          <SidebarProjectLink key={project.id} slug={slug} project={project} />
        ))}
      {!isCollapsed && hasMore && (
        <SidebarProjectsAll slug={slug} count={activeProjects.length} />
      )}
    </>
  )
}
