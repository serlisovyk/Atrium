import type { PropsWithChildren } from 'react'
import type { Member } from '@atrium/shared'

export interface MemberItemProps extends PropsWithChildren {
  member: Member
}
