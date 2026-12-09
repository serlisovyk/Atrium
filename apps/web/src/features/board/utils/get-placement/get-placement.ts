import type { BoardColumnData, BoardPlacement } from '../../types'

function toPlacement(
  column: BoardColumnData,
  taskId: string,
  index: number,
): BoardPlacement {
  const ids = column.cards.map(({ task }) => task.id).filter((id) => id !== taskId)

  return {
    taskId,
    statusId: column.status.id,
    beforeId: ids[index - 1] ?? null,
    afterId: ids[index] ?? null,
  }
}

export function getPlacement(
  columns: readonly BoardColumnData[],
  taskId: string,
  overId: string,
  isBelowOver: boolean,
) {
  const hasTask = (column: BoardColumnData) =>
    column.cards.some((card) => card.task.id === taskId)

  const overColumn = columns.find(({ status }) => status.id === overId)

  if (overColumn && hasTask(overColumn)) return

  if (overColumn) {
    return toPlacement(overColumn, taskId, overColumn.cards.length)
  }

  const column = columns.find(({ cards }) =>
    cards.some((card) => card.task.id === overId),
  )

  if (!column) return

  const overIndex = column.cards.findIndex((card) => card.task.id === overId)

  const isShiftedBelow = isBelowOver && !hasTask(column)

  return toPlacement(column, taskId, isShiftedBelow ? overIndex + 1 : overIndex)
}
