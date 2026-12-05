import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { readSession } from '../read-session'

export async function redirectGuest(queryClient: QueryClient) {
  const user = await readSession(queryClient)

  if (user === null) return

  throw redirect({ to: ROUTES.HOME, replace: true })
}
