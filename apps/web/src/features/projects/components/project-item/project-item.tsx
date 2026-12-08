import { Link } from '@tanstack/react-router'
import { Badge } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import type { ProjectItemProps } from '../../types'
import styles from './project-item.module.css'

export function ProjectItem({ slug, project }: ProjectItemProps) {
  const { key, name, description } = project

  return (
    <li>
      <Link to={ROUTES.PROJECT} params={{ slug, key }} className={styles.item}>
        <Badge>{key}</Badge>{' '}
        <span className={styles.body}>
          <span className={styles.name}>{name}</span>
          {description && <span className={styles.description}>{description}</span>}
        </span>
      </Link>
    </li>
  )
}
