import { STATUS_COLOR, type StatusColor } from '@atrium/shared'
import { LABEL_PALETTE } from '../../constants'

export function getNextLabelColor(labelCount: number): StatusColor {
  return LABEL_PALETTE[labelCount % LABEL_PALETTE.length] ?? STATUS_COLOR.GRAY
}
