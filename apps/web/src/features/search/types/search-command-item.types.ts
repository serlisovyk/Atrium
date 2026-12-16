import type { Command } from '@features/commands'

export interface SearchCommandItem {
  kind: 'command'
  id: string
  command: Command
}
