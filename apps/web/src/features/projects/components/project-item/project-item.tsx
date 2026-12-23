import { Link } from '@tanstack/react-router'
import { Badge } from '@atrium/ui'
import { PictureIcon } from '@shared/components/picture-icon'
import { ROUTES } from '@shared/config'
import { toPlainPictureText } from '@shared/utils/to-plain-picture-text'
import type { ProjectItemProps } from '../../types'
import styles from './project-item.module.css'

export function ProjectItem({ slug, project }: ProjectItemProps) {
  const { id, key, name, description, iconUrl } = project

  return (
    <li>
      <Link to={ROUTES.PROJECT} params={{ slug, key }} className={styles.item}>
        {iconUrl && <PictureIcon id={id} name={name} src={iconUrl} size="md" />}
        <Badge>{key}</Badge>{' '}
        <span className={styles.body}>
          <span className={styles.name}>{name}</span>
          {description && (
            <span className={styles.description}>
              {toPlainPictureText(description)}
            </span>
          )}
        </span>
      </Link>
    </li>
  )
}
