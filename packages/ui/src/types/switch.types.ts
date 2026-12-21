export interface SwitchProps {
  label: string
  description?: string
  isChecked: boolean
  onChange: (isChecked: boolean) => void
  isDisabled?: boolean
}
