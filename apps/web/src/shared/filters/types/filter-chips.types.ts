import type { FilterChip } from './filter-chip.types'

export interface FilterChipsProps {
  chips: readonly FilterChip[]
  onReset: () => void
}
