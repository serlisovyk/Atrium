import type { TaskLinks } from '@atrium/shared'
import { TASK_LINK_GROUPS } from '../../constants'
import type { TaskLinkGroupItems } from '../../types'

export function getLinkGroups(links: TaskLinks): TaskLinkGroupItems[] {
  return TASK_LINK_GROUPS.map((group) => ({ group, items: links[group] })).filter(
    ({ items }) => items.length > 0,
  )
}
