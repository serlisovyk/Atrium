import { FolderKanban } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import type { SidebarProjectsProps } from '@app/types'
import { ROUTES } from '@shared/config'
import { useProjectGroups } from '@features/projects'
import { SidebarLink } from '../sidebar-link'
import { SidebarProjectLink } from '../sidebar-project-link'

export function SidebarProjects({ slug, isCollapsed }: SidebarProjectsProps) {
  const { t } = useTranslation()

  const { activeProjects, isFailed, refetch } = useProjectGroups(slug)

  const hasError = isFailed && !isCollapsed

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
        activeProjects.map((project) => (
          <SidebarProjectLink key={project.id} slug={slug} project={project} />
        ))}
    </>
  )
}
