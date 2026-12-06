import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'

export interface SegmentedSwitchOption<Value extends string> {
  value: Value
  label: string
  icon?: LucideIcon
}

export interface SegmentedSwitchProps<Value extends string> {
  label: string
  options: readonly SegmentedSwitchOption<Value>[]
  value: Value
  onChange: (value: Value) => void
  isDisabled?: boolean
}

export interface SegmentedSwitchStyle extends CSSProperties {
  '--segment-count': number
  '--segment-index': number
}
