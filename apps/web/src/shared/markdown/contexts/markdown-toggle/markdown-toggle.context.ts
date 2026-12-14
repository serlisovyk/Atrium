import { createContext } from 'react'
import type { MarkdownToggle } from '../../types'

export const MarkdownToggleContext = createContext<MarkdownToggle | null>(null)
