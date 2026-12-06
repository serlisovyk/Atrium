import type { UpdateAccountRequest } from '@atrium/shared'
import { useUpdateAccountMutation } from '@features/account'
import { useAccessToken } from '@shared/session'

export function useSavePreferences() {
  const accessToken = useAccessToken()

  const { updateAccount } = useUpdateAccountMutation()

  return (preferences: Pick<UpdateAccountRequest, 'language' | 'theme'>) => {
    if (accessToken === null) return

    updateAccount(preferences).catch(() => undefined)
  }
}
