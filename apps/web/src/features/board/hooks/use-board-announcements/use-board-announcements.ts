import type { Announcements } from '@dnd-kit/core'
import { useTranslation } from 'react-i18next'
import type { BoardColumnData } from '../../types'
import { findBoardItem } from '../../utils'

export function useBoardAnnouncements(
  columns: readonly BoardColumnData[],
): Announcements {
  const { t } = useTranslation()

  return {
    onDragStart: ({ active }) => {
      const item = findBoardItem(columns, String(active.id))

      if (!item) return

      return t('board.drag.pickedUp', { title: item.title })
    },
    onDragOver: ({ active, over }) => {
      const item = findBoardItem(columns, String(active.id))
      const target = over && findBoardItem(columns, String(over.id))

      if (!item || !target) return

      return t('board.drag.over', { title: item.title, target: target.title })
    },
    onDragEnd: ({ active, over }) => {
      const item = findBoardItem(columns, String(active.id))

      if (!item) return

      const { title, statusName, position, total } = item

      if (!over) return t('board.drag.cancelled', { title })

      const target = findBoardItem(columns, String(over.id))

      if (statusName === undefined) {
        return t('board.drag.droppedColumn', {
          title,
          position: target?.position ?? position,
          total,
        })
      }

      const isOverSameColumn = target?.statusName === statusName

      return t('board.drag.dropped', {
        title,
        status: statusName,
        position: isOverSameColumn ? target.position : position,
        total,
      })
    },
    onDragCancel: ({ active }) => {
      const item = findBoardItem(columns, String(active.id))

      if (!item) return

      return t('board.drag.cancelled', { title: item.title })
    },
  }
}
