import type { Member } from '@atrium/shared'

export interface TransferMemberOptionProps {
  member: Member
  groupName: string
  isChecked: boolean
  onSelect: (userId: string) => void
}
