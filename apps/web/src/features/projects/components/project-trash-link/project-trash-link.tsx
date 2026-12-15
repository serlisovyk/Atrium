import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import styles from './project-trash-link.module.css'

export function ProjectTrashLink() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { key } = useProject()

  const label = t('trash.title')

  return (
    <Tooltip label={label}>
      <ButtonLink
        to={ROUTES.PROJECT_TRASH}
        params={{ slug, key }}
        variant="ghost"
        aria-label={label}
      >
        <Trash2
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </ButtonLink>
    </Tooltip>
  )
}
