import type { BoardResponse } from '@atrium/shared'
import { toTaskSummary } from '../tasks.utils'
import { BOARD_COLUMN_CARDS_MAX } from './board.constants'

export function toBoardSummary({ statuses, tasks }: BoardResponse) {
  const columns = [...Map.groupBy(tasks, ({ statusId }) => statusId)]

  const shownIds = new Set(
    columns.flatMap(([, cards]) =>
      cards.slice(0, BOARD_COLUMN_CARDS_MAX).map(({ id }) => id),
    ),
  )

  const hiddenTaskCounts = Object.fromEntries(
    columns
      .filter(([, cards]) => cards.length > BOARD_COLUMN_CARDS_MAX)
      .map(([statusId, cards]) => [statusId, cards.length - BOARD_COLUMN_CARDS_MAX]),
  )

  const summaries = tasks.filter(({ id }) => shownIds.has(id)).map(toTaskSummary)

  return { statuses, tasks: summaries, hiddenTaskCounts }
}
