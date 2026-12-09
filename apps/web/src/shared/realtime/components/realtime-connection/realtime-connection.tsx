import { useRouter } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useRealtimeConnection } from '../../hooks'

export function RealtimeConnection() {
  const router = useRouter()

  useRealtimeConnection(() => {
    void router.navigate({ to: ROUTES.LOGIN, replace: true })
  })

  return null
}
