import { createContext } from 'react'

export const RunningUploadsContext = createContext<Set<string> | null>(null)
