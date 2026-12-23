import { offset, flip, type ComputePositionConfig } from '@floating-ui/dom'
import { fitToWindow } from '@ui/utils/fit-to-window'

export const POPOVER_OFFSET = 4

export const POPOVER_OPTIONS: Partial<ComputePositionConfig> = {
  placement: 'bottom-start',
  strategy: 'fixed',
  middleware: [offset(POPOVER_OFFSET), flip(), ...fitToWindow()],
}
