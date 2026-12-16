import type { LucideIcon } from 'lucide-react'
import type { ShortcutId } from '@features/shortcuts'
import type { CommandAccess } from './command-access.types'
import type { CommandId } from './command-id.types'
import type { CommandTargetKind } from './command-target-kind.types'

export interface CommandDefinition {
  id: CommandId
  icon: LucideIcon
  access: CommandAccess
  shortcutId?: ShortcutId
  targetKind?: CommandTargetKind
}
