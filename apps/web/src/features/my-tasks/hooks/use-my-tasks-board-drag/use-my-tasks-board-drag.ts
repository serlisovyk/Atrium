import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Task } from '@atrium/shared'
import { useBoardDndSetup, useShowMoveError } from '@features/board'
import { useSessionQuery } from '@features/auth'
import { getTaskAccess, useMoveTaskStatusMutation } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import type {
  MyTaskBoardCard,
  MyTaskBoardColumn,
  MyTaskMove,
  UseMyTasksBoardDragProps,
} from '../../types'
import {
  findColumnStatus,
  findMyTaskColumn,
  placeMyTask,
  toMyTaskBoardColumns,
} from '../../utils'
import { useMyTaskStatuses } from '../use-my-task-statuses'

export function useMyTasksBoardDrag(props: UseMyTasksBoardDragProps) {
  const { myTasks, now } = props

  const { t } = useTranslation()

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { showMoveError } = useShowMoveError()

  const { moveTaskStatus } = useMoveTaskStatusMutation(slug)

  const [activeId, setActiveId] = useState<string | null>(null)
  const [move, setMove] = useState<MyTaskMove | null>(null)

  const projectKeys = [...new Set(myTasks.map(({ project }) => project.key))]

  const { getStatuses } = useMyTaskStatuses(slug, projectKeys)

  const previewTasks = move
    ? placeMyTask(myTasks, move.taskId, move.status)
    : myTasks

  const columns = toMyTaskBoardColumns(previewTasks, now, (labelKey) => t(labelKey))

  const activeCard = columns
    .flatMap(({ cards }) => cards)
    .find(({ task }) => task.id === activeId)

  const { sensors, collisionDetection, announcements } = useBoardDndSetup(columns)

  const findTargetStatus = (card: MyTaskBoardCard, column: MyTaskBoardColumn) => {
    const statuses = getStatuses(card.project.key) ?? []

    return findColumnStatus(statuses, column.categories)
  }

  const isBlocked = (column: MyTaskBoardColumn) => {
    if (!activeCard) return false

    const isOwnColumn = column.cards.some(
      ({ task }) => task.id === activeCard.task.id,
    )

    return !isOwnColumn && findTargetStatus(activeCard, column) === undefined
  }

  const blockedColumnIds = columns.filter(isBlocked).map(({ status }) => status.id)

  const canMoveTask = (task: Task) => {
    return getTaskAccess(role, user?.id, task, false).canChangeStatus
  }

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null)

    if (!over) return

    const card = columns
      .flatMap((column) => column.cards)
      .find(({ task }) => task.id === active.id)

    const column = findMyTaskColumn(columns, String(over.id))

    if (!card || !column) return

    const isOwnColumn = column.cards.includes(card)

    const status = findTargetStatus(card, column)

    if (isOwnColumn || !status) return

    const { task, project } = card

    setMove({ taskId: task.id, status })

    moveTaskStatus(
      { projectKey: project.key, number: task.number, statusId: status.id },
      {
        onError: showMoveError('board.moveError'),
        onSettled: () => {
          setMove((current) => (current?.taskId === task.id ? null : current))
        },
      },
    )
  }

  const handleDragCancel = () => setActiveId(null)

  return {
    columns,
    activeCard,
    blockedColumnIds,
    sensors,
    collisionDetection,
    announcements,
    canMoveTask,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
  }
}
