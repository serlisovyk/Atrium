import type { CommandUsage } from '@shared/command-usage'
import type { Command } from '../../types'

export function pickFrequentCommands(
  commands: readonly Command[],
  usage: CommandUsage,
  max: number,
) {
  const sorted = commands.toSorted(
    (first, second) => (usage[second.id] ?? 0) - (usage[first.id] ?? 0),
  )

  return sorted.slice(0, max)
}
