import { rankBetween } from '@atrium/shared'
import { withInitialRanks } from '@shared/utils'
import { TASK_RANK_MAX_LENGTH } from './tasks.constants'
import type { RankedTask, TaskMovePlan } from './tasks.types'

function rankAt(items: readonly RankedTask[], slot: number): string | null {
  const previous = items[slot - 1]?.rank ?? null
  const next = items[slot]?.rank ?? null

  if (previous !== null && next !== null && previous >= next) return null

  const rank = rankBetween(previous, next)

  if (rank.length > TASK_RANK_MAX_LENGTH) return null

  return rank
}

function slotOf(
  others: readonly RankedTask[],
  beforeIndex: number,
  afterIndex: number,
): number {
  if (beforeIndex !== -1) return beforeIndex + 1

  if (afterIndex === -1) return others.length

  return afterIndex
}

export function planTaskMove(
  column: readonly RankedTask[],
  id: string,
  beforeId: string | null,
  afterId: string | null,
): TaskMovePlan | null {
  const others = column.filter((task) => task.id !== id)

  const beforeIndex = others.findIndex((task) => task.id === beforeId)
  const afterIndex = others.findIndex((task) => task.id === afterId)

  const isBeforeMissing = beforeId !== null && beforeIndex === -1
  const isAfterMissing = afterId !== null && afterIndex === -1
  const isMisordered =
    beforeId !== null && afterId !== null && beforeIndex >= afterIndex

  if (isBeforeMissing || isAfterMissing || isMisordered) return null

  const slot = slotOf(others, beforeIndex, afterIndex)

  const rank = rankAt(others, slot)

  if (rank !== null) return { rank, renumbered: [] }

  const renumbered = withInitialRanks(others)

  return {
    rank: rankBetween(
      renumbered[slot - 1]?.rank ?? null,
      renumbered[slot]?.rank ?? null,
    ),
    renumbered,
  }
}
