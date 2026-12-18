import { createContext } from 'react'
import type { MentionSource } from '../../types'

export const MentionSourceContext = createContext<MentionSource | null>(null)
