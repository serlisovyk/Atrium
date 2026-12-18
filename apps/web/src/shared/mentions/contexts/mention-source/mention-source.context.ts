import { createContext } from 'react'
import type { UseMentionCandidates } from '../../types'

export const MentionSourceContext = createContext<UseMentionCandidates | null>(null)
