import type { PropsWithChildren } from 'react'

export interface ProjectGuestRowProps extends PropsWithChildren {
  userId: string
  name: string
  email: string
  avatarUrl: string | null
}
