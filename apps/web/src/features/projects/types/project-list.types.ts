import type { Project } from '@atrium/shared'

export interface ProjectListProps {
  slug: string
  projects: readonly Project[]
}
