import { flip, offset, shift, type ComputePositionConfig } from '@floating-ui/dom'
import { POPOVER_OFFSET } from '@ui/utils/place-popover/constants'

export const TOOLTIP_OPTIONS: Partial<ComputePositionConfig> = {
  placement: 'right',
  strategy: 'fixed',
  middleware: [offset(POPOVER_OFFSET), flip(), shift()],
}

export const MENU_SELECTOR = '[role="menu"]'
