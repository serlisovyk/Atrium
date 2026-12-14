import type { ShowcaseWidth } from './showcase-width.types'

export interface ShowcaseToolbarProps {
  width: ShowcaseWidth
  onWidthChange: (width: ShowcaseWidth) => void
}
