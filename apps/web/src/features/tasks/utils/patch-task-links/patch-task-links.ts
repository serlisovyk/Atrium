import type { TaskLink, TaskLinkGroup, TaskLinks } from '@atrium/shared'

export function addTaskLink(links: TaskLinks, group: TaskLinkGroup, item: TaskLink) {
  return { ...links, [group]: [...links[group], item] }
}

function without(items: TaskLink[], linkId: string) {
  return items.filter(({ id }) => id !== linkId)
}

export function removeTaskLink(links: TaskLinks, linkId: string): TaskLinks {
  return {
    blocks: without(links.blocks, linkId),
    blockedBy: without(links.blockedBy, linkId),
    relates: without(links.relates, linkId),
    duplicates: without(links.duplicates, linkId),
    duplicatedBy: without(links.duplicatedBy, linkId),
  }
}
