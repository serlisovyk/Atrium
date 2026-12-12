import type { KeyboardCoordinateGetter, UniqueIdentifier } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { BoardColumnData } from '../../types'

export function detectBoardKeyboardCoordinates(
  columns: readonly BoardColumnData[],
): KeyboardCoordinateGetter {
  const isColumnId = (id: UniqueIdentifier) =>
    columns.some(({ status }) => status.id === id)

  return (event, args) => {
    if (!isColumnId(args.active)) return sortableKeyboardCoordinates(event, args)

    const droppableRects = new Map(
      Array.from(args.context.droppableRects).filter(([id]) => isColumnId(id)),
    )

    const coordinates = sortableKeyboardCoordinates(event, {
      ...args,
      context: { ...args.context, droppableRects },
    })

    if (!coordinates) return

    const { currentCoordinates } = args

    // Columns share one top edge, so the move is purely horizontal. When the
    // strip has to scroll, the sensor then only scrolls and never moves the
    // dragged column; a vertical step of 1px makes it do both.
    if (coordinates.y !== currentCoordinates.y) return coordinates

    return { x: coordinates.x, y: coordinates.y + 1 }
  }
}
