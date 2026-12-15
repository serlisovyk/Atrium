import type { ReactNode } from 'react'
import type { HelpSectionEntry } from './help-section-entry.types'

export interface HelpSectionProps {
  section: HelpSectionEntry
  children?: ReactNode
}
