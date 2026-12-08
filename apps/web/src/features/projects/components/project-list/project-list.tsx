import { ProjectItem } from '../project-item'
import type { ProjectListProps } from '../../types'
import styles from './project-list.module.css'

export function ProjectList({ slug, projects }: ProjectListProps) {
  return (
    <ul className={styles.list}>
      {projects.map((project) => (
        <ProjectItem key={project.id} slug={slug} project={project} />
      ))}
    </ul>
  )
}
