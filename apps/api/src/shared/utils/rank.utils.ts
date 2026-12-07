import { initialRanks } from '@atrium/shared'

export function withInitialRanks<Item extends object>(items: readonly Item[]) {
  const ranks = initialRanks(items.length)

  return items.flatMap((item, index) => {
    const rank = ranks[index]

    if (rank === undefined) return []

    return [{ ...item, rank }]
  })
}
