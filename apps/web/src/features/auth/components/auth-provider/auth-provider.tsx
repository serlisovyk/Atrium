import type { PropsWithChildren } from 'react'
import { useSessionQuery } from '../../queries'

export function AuthProvider({ children }: PropsWithChildren) {
  useSessionQuery()

  return children
}
