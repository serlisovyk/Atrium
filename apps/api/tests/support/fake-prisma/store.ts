import type {
  AuditEvent,
  Invite,
  Label,
  Membership,
  Notification,
  PasswordResetLink,
  Project,
  ProjectGuest,
  RefreshToken,
  SavedItem,
  Sprint,
  Status,
  Task,
  TaskComment,
  TaskEvent,
  TaskLabel,
  TaskLink,
  TaskTemplate,
  TaskTemplateLabel,
  TaskTimer,
  TaskWatcher,
  TimeEntry,
  User,
  Workspace,
} from '@common/prisma/generated/client'

function table<Row extends object>(): Row[] {
  return []
}

export const db = {
  users: table<User>(),
  refreshTokens: table<RefreshToken>(),
  workspaces: table<Workspace>(),
  memberships: table<Membership>(),
  invites: table<Invite>(),
  projects: table<Project>(),
  projectGuests: table<ProjectGuest>(),
  statuses: table<Status>(),
  labels: table<Label>(),
  sprints: table<Sprint>(),
  tasks: table<Task>(),
  taskEvents: table<TaskEvent>(),
  taskComments: table<TaskComment>(),
  timeEntries: table<TimeEntry>(),
  taskTimers: table<TaskTimer>(),
  taskLabels: table<TaskLabel>(),
  taskLinks: table<TaskLink>(),
  taskTemplates: table<TaskTemplate>(),
  taskTemplateLabels: table<TaskTemplateLabel>(),
  passwordResetLinks: table<PasswordResetLink>(),
  auditEvents: table<AuditEvent>(),
  notifications: table<Notification>(),
  savedItems: table<SavedItem>(),
  taskWatchers: table<TaskWatcher>(),
}

export type TableName = keyof typeof db
