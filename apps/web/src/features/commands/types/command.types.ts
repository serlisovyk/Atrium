import type { LucideIcon } from 'lucide-react'
import type { ShortcutId } from '@features/shortcuts'
import type { CommandId } from './command-id.types'
import type { CommandRunner } from './command-runner.types'
import type { CommandTargetKind } from './command-target-kind.types'

export interface Command {
  id: CommandId
  icon: LucideIcon
  shortcutId?: ShortcutId
  targetKind?: CommandTargetKind
  run: CommandRunner
}
