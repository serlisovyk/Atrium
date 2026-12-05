import { offset, flip, shift, type ComputePositionConfig } from '@floating-ui/dom'

export const POPOVER_OFFSET = 4

export const POPOVER_OPTIONS: Partial<ComputePositionConfig> = {
  placement: 'bottom-start',
  strategy: 'fixed',
  middleware: [offset(POPOVER_OFFSET), flip(), shift()],
}
