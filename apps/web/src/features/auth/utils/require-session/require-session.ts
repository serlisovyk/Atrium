import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { readSession } from '../read-session'

export async function requireSession(queryClient: QueryClient, href: string) {
  const user = await readSession(queryClient)

  if (user) return

  throw redirect({ to: ROUTES.LOGIN, search: { redirect: href }, replace: true })
}
