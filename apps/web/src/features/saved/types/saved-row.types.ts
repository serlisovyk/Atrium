import type { ReactNode } from 'react'

export interface SavedRowProps {
  link: ReactNode
  context: string
  name: string
  onRemove: () => void
}
