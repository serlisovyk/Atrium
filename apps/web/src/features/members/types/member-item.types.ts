import type { PropsWithChildren } from 'react'
import type { Member } from '@atrium/shared'
import type { RowMotion } from '@shared/hooks'

export interface MemberItemProps extends PropsWithChildren {
  member: Member
  motion?: RowMotion
}
