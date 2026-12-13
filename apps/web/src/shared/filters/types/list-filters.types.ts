import type { ReactNode } from 'react'
import type { FilterChip } from './filter-chip.types'

export interface ListFiltersProps {
  text: string
  chips: readonly FilterChip[]
  children: ReactNode
  onTextChange: (text: string) => void
  onReset: () => void
}
