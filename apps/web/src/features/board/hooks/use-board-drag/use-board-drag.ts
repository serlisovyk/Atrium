import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { toFormErrorKind } from '@shared/forms'
import { useShowToast } from '@shared/toast'
import { moveStatusAfter, useMoveStatusMutation } from '@features/statuses'
import { useWorkspace } from '@features/workspaces'
import {
  DRAG_KEYBOARD_CODES,
  MOUSE_ACTIVATION,
  TOUCH_ACTIVATION,
} from '../../constants'
import { useMoveCardMutation } from '../../queries'
import type { BoardColumnMove, BoardPlacement, UseBoardDragProps } from '../../types'
import {
  detectBoardCollisions,
  getColumnAfterId,
  getPlacement,
  groupBoard,
  isBelowOver,
  isSamePlace,
  placeTask,
} from '../../utils'
import { useBoardAnnouncements } from '../use-board-announcements'

export function useBoardDrag(props: UseBoardDragProps) {
  const { projectKey, statuses, tasks, members, labels, now } = props

  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()

  const { moveCard } = useMoveCardMutation(slug, projectKey)
  const { moveStatus } = useMoveStatusMutation(slug, projectKey)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: MOUSE_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: DRAG_KEYBOARD_CODES,
    }),
  )

  const [activeId, setActiveId] = useState<string | null>(null)
  const [placement, setPlacement] = useState<BoardPlacement | null>(null)
  const [columnMove, setColumnMove] = useState<BoardColumnMove | null>(null)

  const previewStatuses = columnMove
    ? moveStatusAfter(statuses, columnMove.statusId, columnMove.afterId)
    : statuses

  const previewTasks = placement ? placeTask(tasks, placement) : tasks
  const columns = groupBoard(previewStatuses, previewTasks, members, labels, now)

  const activeCard = columns
    .flatMap(({ cards }) => cards)
    .find(({ task }) => task.id === activeId)

  const collisionDetection = detectBoardCollisions(columns)
  const announcements = useBoardAnnouncements(columns)

  const findPlacement = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const dragged = active.rect.current.translated

    return getPlacement(
      columns,
      String(active.id),
      String(over.id),
      isBelowOver(dragged, over.rect),
    )
  }

  const isColumnId = (id: string) => {
    return statuses.some((status) => status.id === id)
  }

  const showMoveError = (key: 'board.moveError' | 'board.moveColumnError') => {
    return (error: unknown) => {
      const kind = toFormErrorKind(parseApiError(error).code)

      showToast(t(key, { reason: t(`errors.form.${kind}`) }))
    }
  }

  const dropColumn = ({ active, over }: DragEndEvent) => {
    if (!over) return

    const statusId = String(active.id)
    const afterId = getColumnAfterId(statuses, statusId, String(over.id))

    if (afterId === undefined) return

    setColumnMove({ statusId, afterId })

    moveStatus(
      { statusId, request: { afterId } },
      {
        onError: showMoveError('board.moveColumnError'),
        onSettled: () =>
          setColumnMove((current) =>
            current?.statusId === statusId ? null : current,
          ),
      },
    )
  }

  const dropCard = (event: DragEndEvent) => {
    const taskId = String(event.active.id)

    const task = tasks.find(({ id }) => id === taskId)
    const final = event.over && (findPlacement(event) ?? placement)

    if (!task || !final || isSamePlace(tasks, final)) {
      setPlacement(null)

      return
    }

    setPlacement(final)

    moveCard(
      { number: task.number, placement: final },
      {
        onError: showMoveError('board.moveError'),
        onSettled: () => {
          setPlacement((current) => (current?.taskId === taskId ? null : current))
        },
      },
    )
  }

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
  }

  const handleDragOver = (event: DragOverEvent) => {
    if (isColumnId(String(event.active.id))) return

    const next = findPlacement(event)

    const current = columns.find(({ cards }) => {
      return cards.some(({ task }) => task.id === event.active.id)
    })

    if (!next || next.statusId === current?.status.id) return

    setPlacement(next)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)

    if (isColumnId(String(event.active.id))) {
      dropColumn(event)

      return
    }

    dropCard(event)
  }

  const handleDragCancel = () => {
    setActiveId(null)
    setPlacement(null)
  }

  return {
    columns,
    activeCard,
    sensors,
    collisionDetection,
    announcements,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDragCancel,
  }
}
