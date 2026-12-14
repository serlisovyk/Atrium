import { use } from 'react'
import { MarkdownToggleContext, TaskItemContext } from '../../contexts'
import type { MarkdownCheckboxProps } from '../../types'

export function MarkdownCheckbox({ checked }: MarkdownCheckboxProps) {
  const toggle = use(MarkdownToggleContext)
  const item = use(TaskItemContext)

  return (
    <input
      type="checkbox"
      checked={checked ?? false}
      disabled={!toggle || !item}
      aria-label={item?.label}
      onChange={() => item && toggle?.(item.offset)}
    />
  )
}
