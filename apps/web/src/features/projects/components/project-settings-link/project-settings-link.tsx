import { Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import styles from './project-settings-link.module.css'

export function ProjectSettingsLink() {
  const { t } = useTranslation()

  const { slug, role } = useWorkspace()

  const { key } = useProject()

  const label = t('projects.settings.title')

  if (!MANAGER_ROLES.includes(role)) return

  return (
    <Tooltip label={label}>
      <ButtonLink
        to={ROUTES.PROJECT_SETTINGS}
        params={{ slug, key }}
        variant="ghost"
        aria-label={label}
      >
        <Settings
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </ButtonLink>
    </Tooltip>
  )
}
