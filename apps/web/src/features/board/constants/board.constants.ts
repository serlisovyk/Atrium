import type { KeyboardCodes } from '@dnd-kit/core'

export const BOARD_CARD_VISIBLE_LABELS = 2

export const BOARD_SKELETON_COLUMNS = 3

export const BOARD_SKELETON_CARDS = 3

export const MOUSE_ACTIVATION = { distance: 5 }

export const TOUCH_ACTIVATION = { delay: 250, tolerance: 5 }

export const DRAG_KEYBOARD_CODES: KeyboardCodes = {
  start: ['Space'],
  cancel: ['Escape'],
  end: ['Space'],
}

export const SPRINT_META_SEPARATOR = ' · '

export const MIN_PROGRESS_MAX = 1

export const MS_PER_DAY = 24 * 60 * 60 * 1000
