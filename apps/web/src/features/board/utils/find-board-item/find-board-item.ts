import type { BoardColumnData, BoardItem } from '../../types'

export function findBoardItem(
  columns: readonly BoardColumnData[],
  id: string,
): BoardItem | undefined {
  const columnIndex = columns.findIndex(({ status }) => status.id === id)

  const column = columns[columnIndex]

  if (column) {
    return {
      title: column.status.name,
      statusName: undefined,
      position: columnIndex + 1,
      total: columns.length,
    }
  }

  for (const { status, cards } of columns) {
    const index = cards.findIndex(({ task }) => task.id === id)

    const card = cards[index]

    if (card) {
      return {
        title: card.task.title,
        statusName: status.name,
        position: index + 1,
        total: cards.length,
      }
    }
  }
}
