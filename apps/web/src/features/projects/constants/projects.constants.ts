import {
  ERROR_CODE,
  labelDeletedEventSchema,
  labelEventSchema,
  PROJECT_KEY_MIN_LENGTH,
  projectResyncEventSchema,
  SOCKET_EVENT,
  sprintDeletedEventSchema,
  sprintEventSchema,
  statusDeletedEventSchema,
  statusEventSchema,
  statusMovedEventSchema,
  taskAttachmentEventSchema,
  taskAttachmentRemovedEventSchema,
  taskChangedEventSchema,
  taskDeletedEventSchema,
  taskMovedEventSchema,
  taskTemplateDeletedEventSchema,
  taskTemplateEventSchema,
  toProjectKey,
  trashChangedEventSchema,
  type DeleteProjectRequest,
} from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { SocketSubscription } from '@shared/realtime'
import type {
  CreateProjectFormValues,
  ProjectRoomEvent,
  ProjectSettingsSection,
  UpdateProjectFormValues,
} from '../types'

export const MISSING_PROJECT_ERROR_CODES: readonly string[] = [
  ERROR_CODE.NOT_FOUND,
  ERROR_CODE.VALIDATION_FAILED,
]

export const CREATE_PROJECT_FIELDS: readonly FormFieldConfig<CreateProjectFormValues>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'projects.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'key',
      type: 'text',
      label: 'projects.fields.key',
      hint: {
        key: 'projects.create.keyHint',
        values: { min: PROJECT_KEY_MIN_LENGTH },
      },
      autoComplete: 'off',
      normalize: (value) => value.toUpperCase(),
      suggestFrom: { name: 'name', derive: toProjectKey },
    },
    {
      name: 'description',
      type: 'text',
      label: 'projects.fields.description',
      autoComplete: 'off',
    },
  ]

export const DEFAULT_STATUSES_VALUE = ''

export const CREATE_PROJECT_DEFAULT_VALUES: CreateProjectFormValues = {
  name: '',
  key: '',
  description: '',
  copyStatusesFrom: DEFAULT_STATUSES_VALUE,
}

export const UPDATE_PROJECT_FIELDS: readonly FormFieldConfig<UpdateProjectFormValues>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'projects.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'description',
      type: 'text',
      label: 'projects.fields.description',
      autoComplete: 'off',
    },
  ]

export const DELETE_PROJECT_FIELDS: readonly FormFieldConfig<DeleteProjectRequest>[] =
  [
    {
      name: 'key',
      type: 'text',
      label: 'projects.fields.confirmKey',
      autoComplete: 'off',
      normalize: (value) => value.toUpperCase(),
    },
  ]

export const DELETE_PROJECT_DEFAULT_VALUES: DeleteProjectRequest = { key: '' }

export const LABEL_ROOM_SUBSCRIPTIONS: readonly SocketSubscription<ProjectRoomEvent>[] =
  [
    { name: SOCKET_EVENT.LABEL_CREATED, schema: labelEventSchema },
    { name: SOCKET_EVENT.LABEL_UPDATED, schema: labelEventSchema },
    { name: SOCKET_EVENT.LABEL_DELETED, schema: labelDeletedEventSchema },
  ]

export const TASK_TEMPLATE_ROOM_SUBSCRIPTIONS: readonly SocketSubscription<ProjectRoomEvent>[] =
  [
    { name: SOCKET_EVENT.TASK_TEMPLATE_CREATED, schema: taskTemplateEventSchema },
    { name: SOCKET_EVENT.TASK_TEMPLATE_UPDATED, schema: taskTemplateEventSchema },
    {
      name: SOCKET_EVENT.TASK_TEMPLATE_DELETED,
      schema: taskTemplateDeletedEventSchema,
    },
  ]

export const SPRINT_ROOM_SUBSCRIPTIONS: readonly SocketSubscription<ProjectRoomEvent>[] =
  [
    { name: SOCKET_EVENT.SPRINT_CREATED, schema: sprintEventSchema },
    { name: SOCKET_EVENT.SPRINT_UPDATED, schema: sprintEventSchema },
    { name: SOCKET_EVENT.SPRINT_DELETED, schema: sprintDeletedEventSchema },
  ]

export const PROJECT_ROOM_SUBSCRIPTIONS: readonly SocketSubscription<ProjectRoomEvent>[] =
  [
    { name: SOCKET_EVENT.STATUS_CREATED, schema: statusEventSchema },
    { name: SOCKET_EVENT.STATUS_UPDATED, schema: statusEventSchema },
    { name: SOCKET_EVENT.STATUS_MOVED, schema: statusMovedEventSchema },
    { name: SOCKET_EVENT.STATUS_DELETED, schema: statusDeletedEventSchema },
    { name: SOCKET_EVENT.TASK_CREATED, schema: taskChangedEventSchema },
    { name: SOCKET_EVENT.TASK_UPDATED, schema: taskChangedEventSchema },
    { name: SOCKET_EVENT.TASK_MOVED, schema: taskMovedEventSchema },
    { name: SOCKET_EVENT.TASK_DELETED, schema: taskDeletedEventSchema },
    { name: SOCKET_EVENT.TASK_RESTORED, schema: taskChangedEventSchema },
    { name: SOCKET_EVENT.ATTACHMENT_ADDED, schema: taskAttachmentEventSchema },
    {
      name: SOCKET_EVENT.ATTACHMENT_REMOVED,
      schema: taskAttachmentRemovedEventSchema,
    },
    { name: SOCKET_EVENT.PROJECT_RESYNC, schema: projectResyncEventSchema },
  ]

export const TRASH_ROOM_SUBSCRIPTIONS: readonly SocketSubscription<ProjectRoomEvent>[] =
  [{ name: SOCKET_EVENT.TRASH_CHANGED, schema: trashChangedEventSchema }]

export const PROJECT_SETTINGS_MENU_QUERY = '(width >= 48rem)'

export const PROJECT_SETTINGS_SECTIONS: readonly ProjectSettingsSection[] = [
  { id: 'general', labelKey: 'projects.update.title', isManagerOnly: true },
  { id: 'statuses', labelKey: 'statuses.title', isManagerOnly: true },
  { id: 'labels', labelKey: 'labels.title', isManagerOnly: false },
  { id: 'templates', labelKey: 'taskTemplates.title', isManagerOnly: true },
  { id: 'sprints', labelKey: 'projects.sprintsSection.title', isManagerOnly: true },
  { id: 'access', labelKey: 'projects.guests.title', isManagerOnly: true },
  { id: 'danger', labelKey: 'projects.archiveSection.title', isManagerOnly: true },
]
