import type { ProjectListItem } from '@atrium/shared'

export interface SidebarProjectsProps {
  slug: string
  isCollapsed: boolean
}

export interface SidebarProjectsToggleProps {
  isFolded: boolean
  onToggle: () => void
}

export interface SidebarProjectsAllProps {
  slug: string
  count: number
}

export interface SidebarProjectLinkProps {
  slug: string
  project: ProjectListItem
}

export interface SidebarFavouritesProps {
  slug: string
  projects: ProjectListItem[]
}

export interface SidebarFavouriteKeyProps {
  slug: string
  project: ProjectListItem
}
