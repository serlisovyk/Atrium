import { InviteScreen } from '@features/invites'
import { InvalidLinkPage } from '@pages/invalid-link-page'
import type { InvitePageProps } from '../types'

export function InvitePage({ token }: InvitePageProps) {
  return <InviteScreen token={token} invalidLink={<InvalidLinkPage />} />
}
