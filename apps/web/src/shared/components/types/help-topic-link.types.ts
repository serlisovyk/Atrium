import type { ReactNode } from 'react'
import type { HelpSectionId } from '@shared/types'

export interface HelpTopicLinkProps {
  section: HelpSectionId
  children: ReactNode
  onClick?: () => void
}
