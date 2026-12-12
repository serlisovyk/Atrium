import type { Project } from '@atrium/shared'

export interface SidebarProjectsProps {
  slug: string
  isCollapsed: boolean
}

export interface SidebarProjectsAllProps {
  slug: string
  count: number
}

export interface SidebarProjectLinkProps {
  slug: string
  project: Project
}
