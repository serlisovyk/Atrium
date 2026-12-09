import {
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  type CollisionDetection,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import type { BoardColumnData } from '../../types'

export function detectBoardCollisions(
  columns: readonly BoardColumnData[],
): CollisionDetection {
  return (args) => {
    const isColumnId = (id: UniqueIdentifier) => {
      return columns.some(({ status }) => status.id === id)
    }

    if (isColumnId(args.active.id)) {
      return closestCenter({
        ...args,
        droppableContainers: args.droppableContainers.filter(({ id }) =>
          isColumnId(id),
        ),
      })
    }

    const pointerCollisions = pointerWithin(args)

    const collisions =
      pointerCollisions.length > 0 ? pointerCollisions : rectIntersection(args)

    const overId = getFirstCollision(collisions, 'id')

    if (overId === null) return []

    const column = columns.find(({ status }) => status.id === overId)

    if (!column || column.cards.length === 0) return [{ id: overId }]

    const cardIds = column.cards.map(({ task }) => task.id)

    const [nearest] = closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter(({ id }) => {
        return cardIds.includes(String(id))
      }),
    })

    return [nearest ?? { id: overId }]
  }
}
