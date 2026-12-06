import type { PropsWithChildren } from 'react'
import { useSession } from '../../hooks'

export function AuthProvider({ children }: PropsWithChildren) {
  useSession()

  return children
}
