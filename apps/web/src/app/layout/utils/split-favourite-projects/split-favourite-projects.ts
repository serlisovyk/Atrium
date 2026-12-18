import type { ProjectListItem, SavedItem } from '@atrium/shared'
import { SAVED_KIND } from '@atrium/shared'

export function splitFavouriteProjects(
  projects: ProjectListItem[],
  savedItems: SavedItem[] | undefined,
) {
  // The API lists the newest saved first: the earliest saved is the last there.
  const savedIds = (savedItems ?? [])
    .filter((item) => item.kind === SAVED_KIND.PROJECT)
    .map(({ project }) => project.id)
    .reverse()

  const rankOf = ({ id }: ProjectListItem) => {
    const index = savedIds.indexOf(id)

    return index === -1 ? savedIds.length : index
  }

  const favourites = projects
    .filter(({ isSaved }) => isSaved)
    .toSorted((first, second) => rankOf(first) - rankOf(second))

  const others = projects.filter(({ isSaved }) => !isSaved)

  return { favourites, others }
}
