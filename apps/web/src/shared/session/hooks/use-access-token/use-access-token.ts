import { useAuthStore } from '../../auth-store'

export function useAccessToken() {
  return useAuthStore((state) => state.accessToken)
}
