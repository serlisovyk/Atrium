import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  DRAG_KEYBOARD_CODES,
  MOUSE_ACTIVATION,
  TOUCH_ACTIVATION,
} from '../../constants'
import type { BoardColumnData } from '../../types'
import { detectBoardCollisions, detectBoardKeyboardCoordinates } from '../../utils'
import { useBoardAnnouncements } from '../use-board-announcements'

export function useBoardDndSetup(columns: readonly BoardColumnData[]) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: MOUSE_ACTIVATION }),
    useSensor(TouchSensor, { activationConstraint: TOUCH_ACTIVATION }),
    useSensor(KeyboardSensor, {
      coordinateGetter: detectBoardKeyboardCoordinates(columns),
      keyboardCodes: DRAG_KEYBOARD_CODES,
    }),
  )

  const collisionDetection = detectBoardCollisions(columns)
  const announcements = useBoardAnnouncements(columns)

  return { sensors, collisionDetection, announcements }
}
