import type { Command } from '@features/commands'
import type { SearchGroup, SearchItem } from '../../types'

export function toCommandGroups(commands: readonly Command[]): SearchGroup[] {
  if (commands.length === 0) return []

  const items = commands.map((command): SearchItem => {
    return { kind: 'command', id: `command-${command.id}`, command }
  })

  return [{ id: 'commands', labelKey: 'search.groups.commands', items }]
}
