import {
  Ban,
  Building2,
  Circle,
  Crown,
  DoorOpen,
  FolderArchive,
  FolderOpen,
  FolderPen,
  FolderPlus,
  FolderX,
  KeyRound,
  Link,
  Key,
  Link2,
  LockKeyhole,
  LogOut,
  MailCheck,
  MailPlus,
  MailX,
  Pencil,
  Play,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserRoundCog,
  UserRoundMinus,
  UserRoundPlus,
  UserRoundX,
} from 'lucide-react'
import { AUDIT_EVENT_TYPE, type AuditEventType } from '@atrium/shared'
import type { AuditEventIcon } from '../types'

export const AUDIT_EVENT_CATEGORY = {
  DANGER: 'danger',
  PEOPLE: 'people',
  SETTINGS: 'settings',
} as const

export const AUDIT_EVENT_ICONS: Record<AuditEventType, AuditEventIcon> = {
  [AUDIT_EVENT_TYPE.PASSWORD_CHANGED]: {
    icon: KeyRound,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE]: {
    icon: LogOut,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.RESET_LINK_CREATED]: {
    icon: Link,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.PASSWORD_RESET]: {
    icon: LockKeyhole,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.ACCOUNT_BANNED]: {
    icon: Ban,
    category: AUDIT_EVENT_CATEGORY.DANGER,
  },
  [AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED]: {
    icon: ShieldCheck,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.JOB_RUN_REQUESTED]: {
    icon: Play,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.ACCESS_TOKEN_CREATED]: {
    icon: Key,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.ACCESS_TOKEN_REVOKED]: {
    icon: ShieldOff,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.ACCOUNT_DELETED]: {
    icon: UserRoundX,
    category: AUDIT_EVENT_CATEGORY.DANGER,
  },
  [AUDIT_EVENT_TYPE.WORKSPACE_CREATED]: {
    icon: Building2,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.WORKSPACE_RENAMED]: {
    icon: Pencil,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED]: {
    icon: Link2,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.WORKSPACE_DELETED]: {
    icon: Trash2,
    category: AUDIT_EVENT_CATEGORY.DANGER,
  },
  [AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED]: {
    icon: Crown,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.INVITE_CREATED]: {
    icon: MailPlus,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.INVITE_REVOKED]: {
    icon: MailX,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.INVITE_USED]: {
    icon: MailCheck,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED]: {
    icon: UserRoundCog,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.MEMBER_REMOVED]: {
    icon: UserRoundMinus,
    category: AUDIT_EVENT_CATEGORY.DANGER,
  },
  [AUDIT_EVENT_TYPE.MEMBER_LEFT]: {
    icon: DoorOpen,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.PROJECT_CREATED]: {
    icon: FolderPlus,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.PROJECT_GUEST_ADDED]: {
    icon: UserRoundPlus,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.PROJECT_GUEST_REMOVED]: {
    icon: UserRoundMinus,
    category: AUDIT_EVENT_CATEGORY.PEOPLE,
  },
  [AUDIT_EVENT_TYPE.PROJECT_RENAMED]: {
    icon: FolderPen,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.PROJECT_ARCHIVED]: {
    icon: FolderArchive,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.PROJECT_RESTORED]: {
    icon: FolderOpen,
    category: AUDIT_EVENT_CATEGORY.SETTINGS,
  },
  [AUDIT_EVENT_TYPE.PROJECT_DELETED]: {
    icon: FolderX,
    category: AUDIT_EVENT_CATEGORY.DANGER,
  },
}

export const DEFAULT_AUDIT_EVENT_ICON: AuditEventIcon = {
  icon: Circle,
  category: AUDIT_EVENT_CATEGORY.PEOPLE,
}

export const RECENT_AUDIT_EVENTS_COUNT = 5
