import { useQueryClient } from '@tanstack/react-query'
import { useEffect, type PropsWithChildren } from 'react'
import { sessionLostEmitter } from '@shared/api'
import { useSession } from '../hooks'
import { closeSession } from '../utils'

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()

  useSession()

  useEffect(
    () => sessionLostEmitter.subscribe(() => closeSession(queryClient)),
    [queryClient],
  )

  return children
}
