import { STATUS_COLOR, type StatusColor } from '@atrium/shared'

const PALETTE = Object.values(STATUS_COLOR)

export function getNextLabelColor(labelCount: number): StatusColor {
  return PALETTE[labelCount % PALETTE.length] ?? STATUS_COLOR.GRAY
}
