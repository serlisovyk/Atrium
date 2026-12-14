import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import type { ProjectSubpageHeaderProps } from '../../types'
import styles from './project-subpage-header.module.css'

export function ProjectSubpageHeader({ title }: ProjectSubpageHeaderProps) {
  const { slug } = useWorkspace()

  const { key, name } = useProject()

  return (
    <header className={styles.header}>
      <Link to={ROUTES.PROJECT} params={{ slug, key }} className={styles.back}>
        {name}
      </Link>
      <h1 className={styles.title}>{title}</h1>
    </header>
  )
}
