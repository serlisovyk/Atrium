export const SLUG_PARAM = {
  name: 'slug',
  description: 'The slug of the workspace.',
  example: 'my-team',
} as const

export const KEY_PARAM = {
  name: 'key',
  description: 'The key of the project: 2 to 5 Latin capital letters.',
  example: 'WEB',
} as const

export const TASK_NUMBER_PARAM = {
  name: 'number',
  description: 'The number of the task in its project: the `12` of `WEB-12`.',
  example: 12,
} as const

export const UNAUTHORIZED_DESCRIPTION = 'The token is missing, malformed or expired.'

export const FORBIDDEN_DESCRIPTION = 'The caller is a guest of the workspace.'

export const PROJECT_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, or the workspace has no project with this key that the caller may see: the same answer for all.'

export const ARCHIVED_DESCRIPTION = 'The project is archived: `PROJECT_ARCHIVED`.'

export const WORKSPACE_NOT_FOUND_DESCRIPTION =
  'There is no such workspace or the caller is not a member of it: the same answer for both.'

export const TASK_NOT_FOUND_DESCRIPTION =
  'There is no such workspace, the caller is not a member of it, the workspace has no project with this key that the caller may see, or the project has no task with this number: the same answer for all.'
