export interface AuthState {
  accessToken: string | null
  setAccessToken: (accessToken: string) => void
  clear: () => void
}
