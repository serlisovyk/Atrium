import { createContext } from 'react'
import type { MentionDirectory } from '../../types'

export const MentionDirectoryContext = createContext<MentionDirectory>({
  names: new Map(),
  currentUserId: null,
})
