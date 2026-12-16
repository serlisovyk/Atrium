import type { CommandTarget } from '@features/commands'

export interface SearchTargetItem {
  kind: 'target'
  id: string
  target: CommandTarget
}
