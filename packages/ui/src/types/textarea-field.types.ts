import type { ComponentPropsWithRef, ReactNode } from 'react'

export interface TextareaFieldProps extends ComponentPropsWithRef<'textarea'> {
  label: string
  hint?: string
  error?: string
  action?: ReactNode
  isCollapsed?: boolean
}
