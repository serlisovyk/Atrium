import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
  type LucideIcon,
} from 'lucide-react'
import {
  SOCKET_EVENT,
  SPRINT_STATE,
  taskCommentDeletedEventSchema,
  taskCommentEventSchema,
  timeEntryDeletedEventSchema,
  timeEntryEventSchema,
  timerStartedEventSchema,
  timerStoppedEventSchema,
  TASK_LINK_GROUP,
  TASK_POINTS,
  TASK_PRIORITY,
  WORKSPACE_ROLE,
  type SprintState,
  type TaskLinkGroup,
  type TaskFeedCursor,
  type WorkspaceRole,
} from '@atrium/shared'
import type {
  FormFieldConfig,
  FormFieldOption,
  FormFieldSelectOption,
  FormFieldTextOption,
} from '@shared/forms'
import type { SocketSubscription } from '@shared/realtime'
import type {
  AttachmentKind,
  AttachmentKindPattern,
  CommentFormValues,
  CreateTaskFormValues,
  RelativeTimeUnit,
  SubtaskFormValues,
  TaskLinkFormValues,
  TaskCommentRoomEvent,
  TaskTimeRoomEvent,
  TemplateTaskFormValues,
  TimeEntryFormValues,
  TimerRoomEvent,
} from '../types'

export const MINUTES_PER_HOUR = 60

export const ESTIMATE_PRESET_MINUTES: readonly number[] = [
  15, 30, 60, 120, 180, 240, 360, 480,
]

export const ESTIMATE_PATTERN =
  /^(?=\d)(?:(\d+)\s*(?:h|г)\s*)?(?:(\d+)\s*(?:m|хв)\s*)?$/iu

export const DURATION_PATTERN =
  /^(?=\d)(?:(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?|h|годин[аиу]?|год|г)\s*)?(?:(\d+)\s*(?:minutes?|mins?|m|хвилин[аиу]?|хв)\s*)?$/iu

export const TASK_EDITOR_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
]

export const TASK_NUMBER_PATTERN = /^[1-9]\d*$/

export const TASK_DIALOG_SKELETON_ROWS = 6

export const UNASSIGNED_VALUE = ''

export const TASK_FEED_SKELETON_ROWS = 3

export const TASK_TIME_SKELETON_ROWS = 2

export const FEED_FIRST_PAGE: TaskFeedCursor | undefined = undefined

export const TIME_ENTRIES_FIRST_PAGE = 1

export const TASK_COMMENT_SUBSCRIPTIONS: readonly SocketSubscription<TaskCommentRoomEvent>[] =
  [
    { name: SOCKET_EVENT.COMMENT_CREATED, schema: taskCommentEventSchema },
    { name: SOCKET_EVENT.COMMENT_UPDATED, schema: taskCommentEventSchema },
    { name: SOCKET_EVENT.COMMENT_DELETED, schema: taskCommentDeletedEventSchema },
  ]

export const TASK_TIME_SUBSCRIPTIONS: readonly SocketSubscription<TaskTimeRoomEvent>[] =
  [
    { name: SOCKET_EVENT.TIME_ENTRY_CREATED, schema: timeEntryEventSchema },
    { name: SOCKET_EVENT.TIME_ENTRY_UPDATED, schema: timeEntryEventSchema },
    { name: SOCKET_EVENT.TIME_ENTRY_DELETED, schema: timeEntryDeletedEventSchema },
  ]

export const MILLISECONDS_PER_SECOND = 1000

export const SECONDS_PER_MINUTE = 60

export const CLOCK_PART_LENGTH = 2

export const TICK_INTERVAL = 250

export const TASK_PREFETCH_DELAY = 150

export const TASK_PREFETCH_POINTERS: readonly string[] = ['mouse', 'pen']

export const TIMER_SUBSCRIPTIONS: readonly SocketSubscription<TimerRoomEvent>[] = [
  { name: SOCKET_EVENT.TIMER_STARTED, schema: timerStartedEventSchema },
  { name: SOCKET_EVENT.TIMER_STOPPED, schema: timerStoppedEventSchema },
]

export const RELATIVE_TIME_UNITS: readonly RelativeTimeUnit[] = [
  { unit: 'year', seconds: 31_536_000 },
  { unit: 'month', seconds: 2_592_000 },
  { unit: 'day', seconds: 86_400 },
  { unit: 'hour', seconds: 3600 },
  { unit: 'minute', seconds: 60 },
]

export const TASK_PRIORITY_OPTIONS = Object.values(
  TASK_PRIORITY,
).map<FormFieldOption>((priority) => ({
  value: priority,
  label: `tasks.options.priority.${priority}`,
}))

export const NO_POINTS_VALUE = ''

export const NO_SPRINT_VALUE = ''

export const NO_TEMPLATE_VALUE = ''

export const OPEN_SPRINT_STATES: readonly SprintState[] = [
  SPRINT_STATE.PLANNED,
  SPRINT_STATE.ACTIVE,
]

export const TASK_POINTS_VALUES: readonly string[] = [
  NO_POINTS_VALUE,
  ...TASK_POINTS.map(String),
]

export const TASK_POINTS_OPTIONS: readonly FormFieldSelectOption[] = [
  { value: NO_POINTS_VALUE, label: 'tasks.options.noPoints' },
  ...TASK_POINTS.map<FormFieldTextOption>((points) => ({
    value: String(points),
    text: String(points),
  })),
]

export const SUBTASK_DEFAULT_VALUES: SubtaskFormValues = { title: '' }

export const SUBTASK_FIELDS: readonly FormFieldConfig<SubtaskFormValues>[] = [
  {
    name: 'title',
    type: 'text',
    label: 'tasks.fields.subtaskTitle',
    autoComplete: 'off',
  },
]

export const COMMENT_DEFAULT_VALUES: CommentFormValues = { body: '' }

export const COMMENT_FIELDS: readonly FormFieldConfig<CommentFormValues>[] = [
  { name: 'body', type: 'markdown', label: 'tasks.fields.comment' },
]

export const TIME_ENTRY_FIELDS: readonly FormFieldConfig<TimeEntryFormValues>[] = [
  {
    name: 'duration',
    type: 'text',
    label: 'tasks.fields.duration',
    placeholder: 'tasks.fields.durationPlaceholder',
    autoComplete: 'off',
  },
  { name: 'date', type: 'date', label: 'tasks.fields.date' },
  { name: 'note', type: 'text', label: 'tasks.fields.note', autoComplete: 'off' },
]

export const CREATE_TASK_DEFAULT_VALUES: CreateTaskFormValues = {
  title: '',
  statusId: '',
  assigneeId: UNASSIGNED_VALUE,
  priority: TASK_PRIORITY.NONE,
  dueDate: '',
  estimate: '',
}

export const TEMPLATE_TASK_DEFAULT_VALUES: TemplateTaskFormValues = {
  ...CREATE_TASK_DEFAULT_VALUES,
  description: '',
  points: NO_POINTS_VALUE,
  sprintId: NO_SPRINT_VALUE,
  labelIds: [],
}

export const TASK_LINK_GROUPS: readonly TaskLinkGroup[] = [
  TASK_LINK_GROUP.BLOCKS,
  TASK_LINK_GROUP.BLOCKED_BY,
  TASK_LINK_GROUP.RELATES,
  TASK_LINK_GROUP.DUPLICATES,
  TASK_LINK_GROUP.DUPLICATED_BY,
]

export const TASK_LINK_GROUP_OPTIONS = TASK_LINK_GROUPS.map<FormFieldOption>(
  (group) => ({ value: group, label: `tasks.options.linkGroup.${group}` }),
)

export const TASK_LINK_DEFAULT_VALUES: TaskLinkFormValues = {
  group: TASK_LINK_GROUP.BLOCKS,
  taskKey: '',
}

export const TASK_LINKS_SKELETON_ROWS = 2

export const PENDING_LINK_ID_PREFIX = 'pending-'

export const UNDO_DELETE_DURATION = 8000

export const COMMENT_ANCHOR_PREFIX = 'comment-'

export const ATTACHMENT_LINKS_REFRESH_MARGIN_MS = 6 * 60 * 1000

export const ATTACHMENT_LINKS_REFRESH_MIN_MS = 60 * 1000

export const TASK_ATTACHMENTS_SKELETON_ROWS = 2

export const ATTACHMENT_SIZE_UNITS = [
  { unit: 'megabyte', bytes: 1024 * 1024 },
  { unit: 'kilobyte', bytes: 1024 },
] as const

export const ATTACHMENT_ICONS: Record<AttachmentKind, LucideIcon> = {
  picture: FileImage,
  document: FileText,
  spreadsheet: FileSpreadsheet,
  slides: Presentation,
  archive: FileArchive,
  video: FileVideo,
  audio: FileAudio,
  other: File,
}

export const ATTACHMENT_KIND_PATTERNS: readonly AttachmentKindPattern[] = [
  { kind: 'picture', pattern: /^image\// },
  { kind: 'video', pattern: /^video\// },
  { kind: 'audio', pattern: /^audio\// },
  { kind: 'spreadsheet', pattern: /spreadsheet|csv/ },
  { kind: 'slides', pattern: /presentation/ },
  { kind: 'archive', pattern: /zip|compressed/ },
  { kind: 'document', pattern: /^text\/|pdf|json|document|opendocument\.text/ },
]

export const ATTACHMENT_UPLOADS_AT_ONCE = 3

export const EXTENSION_MIME_TYPES: ReadonlyMap<string, string> = new Map([
  ['zip', 'application/zip'],
  ['7z', 'application/x-7z-compressed'],
  ['rar', 'application/x-rar-compressed'],
  ['gz', 'application/gzip'],
  ['csv', 'text/csv'],
  ['md', 'text/markdown'],
])
