import type {
  AuditEventType,
  SprintState,
  StatusCategory,
  StatusColor,
  TaskEventChange,
  TaskLinkType,
  TaskPriority,
  WorkspaceRole,
} from '@atrium/shared'

export type Row = Record<string, unknown>

export interface Args {
  where?: Row
  data?: Row
  select?: Row
  orderBy?: Row | Row[]
  skip?: number
  take?: number
  skipDuplicates?: boolean
  by?: string[]
  _sum?: Row
}

export interface CreateManyArgs extends Omit<Args, 'data'> {
  data?: Row[]
}

export interface StoredUser {
  id: string
  email: string
  name: string
  language: string
  theme: string
  textSize: string
  highContrast: boolean
  underlineLinks: boolean
  reduceMotion: boolean
  passwordHash: string
  bannedAt: Date | null
  banReason: string | null
  lastWorkspaceId: string | null
  createdAt: Date
}

export interface StoredRefreshToken {
  id: string
  userId: string
  sessionId: string
  tokenHash: string
  expiresAt: Date
  rotatedAt: Date | null
  createdAt: Date
}

export interface StoredWorkspace {
  id: string
  name: string
  slug: string
  createdAt: Date
}

export interface StoredMembership {
  id: string
  userId: string
  workspaceId: string
  role: WorkspaceRole
  createdAt: Date
}

export interface StoredInvite {
  id: string
  workspaceId: string
  tokenHash: string
  role: WorkspaceRole
  expiresAt: Date
  maxUses: number | null
  usedCount: number
  createdById: string
  revokedAt: Date | null
  createdAt: Date
}

export interface StoredProject {
  id: string
  workspaceId: string
  name: string
  key: string
  description: string
  archivedAt: Date | null
  sprintsEnabled: boolean
  taskCounter: number
  sprintCounter: number
  createdAt: Date
  updatedAt: Date
}

export interface StoredProjectGuest {
  id: string
  projectId: string
  membershipId: string
  createdAt: Date
}

export interface StoredStatus {
  id: string
  projectId: string
  name: string
  color: StatusColor
  category: StatusCategory
  rank: string
  createdAt: Date
}

export interface StoredLabel {
  id: string
  projectId: string
  name: string
  nameKey: string
  color: StatusColor
  createdAt: Date
}

export interface StoredSprint {
  id: string
  projectId: string
  number: number
  name: string
  goal: string
  startDate: Date | null
  endDate: Date | null
  state: SprintState
  startPoints: number | null
  completedPoints: number | null
  createdAt: Date
  updatedAt: Date
}

export interface StoredTaskTemplate {
  id: string
  projectId: string
  name: string
  nameKey: string
  titlePrefix: string
  description: string
  priority: TaskPriority
  estimateMinutes: number | null
  points: number | null
  createdAt: Date
  updatedAt: Date
}

export interface StoredTaskTemplateLabel {
  templateId: string
  labelId: string
}

export interface StoredTaskLabel {
  taskId: string
  labelId: string
}

export interface StoredTask {
  id: string
  projectId: string
  number: number
  title: string
  description: string
  statusId: string
  assigneeId: string | null
  creatorId: string
  dueDate: Date | null
  estimateMinutes: number | null
  points: number | null
  sprintId: string | null
  priority: TaskPriority
  parentId: string | null
  rank: string
  closedAt: Date | null
  deletedAt: Date | null
  deletedById: string | null
  deletedWithParent: boolean
  createdAt: Date
  updatedAt: Date
}

export interface StoredTaskComment {
  id: string
  taskId: string
  authorId: string
  body: string
  createdAt: Date
  editedAt: Date | null
}

export interface StoredTimeEntry {
  id: string
  taskId: string
  authorId: string
  date: Date
  minutes: number
  note: string
  createdAt: Date
  updatedAt: Date
}

export interface StoredTaskLink {
  id: string
  fromTaskId: string
  toTaskId: string
  type: TaskLinkType
  createdById: string
  createdAt: Date
}

export interface StoredTaskTimer {
  id: string
  userId: string
  taskId: string
  date: Date
  startedAt: Date
}

export interface StoredNotification {
  id: string
  userId: string
  workspaceId: string | null
  projectId: string | null
  readAt: Date | null
  createdAt: Date
}

export interface StoredSavedItem {
  id: string
  userId: string
  taskId: string | null
  projectId: string | null
  createdAt: Date
}

export interface StoredTaskWatcher {
  taskId: string
  userId: string
  unwatchedAt: Date | null
  createdAt: Date
}

export interface StoredTaskEventBase {
  id: string
  taskId: string
  actorId: string
  createdAt: Date
}

export type StoredTaskEvent = TaskEventChange & StoredTaskEventBase

export interface StoredResetLink {
  id: string
  userId: string
  tokenHash: string
  expiresAt: Date
  usedAt: Date | null
}

export interface StoredAuditEvent {
  id: string
  type: AuditEventType
  actorId: string
  targetId: string | null
  workspaceId: string | null
  reason: string | null
  details: Record<string, string> | null
  createdAt: Date
}

export interface ModelOptions {
  rows: object[]
  unique: string[][]
  defaults: () => Row
  enrich?: (row: Row) => Row
  onDelete?: (row: Row) => void
}
