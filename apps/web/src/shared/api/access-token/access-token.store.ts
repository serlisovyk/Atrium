let accessToken: string | null = null

export const accessTokenStore = {
  get: () => accessToken,
  set: (nextAccessToken: string | null) => {
    accessToken = nextAccessToken
  },
}
