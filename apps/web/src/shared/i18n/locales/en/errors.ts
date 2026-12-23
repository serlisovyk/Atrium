import type { LocaleShape } from '../../types'
import type { errors as ukErrors } from '../uk/errors'

export const errors = {
  field: {
    REQUIRED: 'This field is required',
    TOO_SHORT: 'The value is too short',
    TOO_LONG: 'The value is too long',
    INVALID_EMAIL: 'Enter a valid email address',
    INVALID: 'The value is not valid',
    EMAIL_TAKEN: 'This email is already registered',
    SLUG_TAKEN: 'This address is already taken',
    KEY_TAKEN: 'This key is already taken',
    NAME_TAKEN: 'This name is already taken',
    WRONG_PASSWORD: 'The current password is wrong',
    MISMATCH: 'The passwords do not match',
    ESTIMATE_STEP: 'The step is 15 minutes',
    SAME_TASK: 'A task cannot be linked to itself',
    ALREADY_LINKED: 'These tasks are already linked this way',
    PICTURE_UPLOADING: 'Wait for the picture to upload or remove its line',
    LINK_CYCLE: 'This link would make the tasks block each other in a circle',
  },
  form: {
    INVALID_CREDENTIALS: 'Wrong email or password',
    TOO_MANY_REQUESTS: 'Too many attempts. Try again later',
    PROJECT_ARCHIVED: 'The project is archived: restore it to change it',
    NOT_A_GUEST: 'This member is no longer a guest',
    STATUS_REQUIRED:
      'The project needs at least one open status and at least one "Done" status',
    TASK_LINKS_LIMIT: 'The task has the most links it can have',
    TASK_ATTACHMENTS_LIMIT: 'The task has the most files it can have',
    TASK_EDIT_CONFLICT: 'Someone else changed this task while you were editing it',
    LABELS_LIMIT: 'The project has the most labels it can have',
    STATUSES_LIMIT: 'The project has the most statuses it can have',
    SPRINTS_LIMIT: 'The project has the most sprints it can have',
    TASK_TEMPLATES_LIMIT: 'The project has the most task templates it can have',
    PROJECT_GUESTS_LIMIT: 'The project has the most guests it can have',
    PROJECTS_LIMIT: 'The workspace has the most projects it can have',
    WORKSPACE_MEMBERS_LIMIT: 'The workspace has the most members it can have',
    FILE_NOT_UPLOADED: 'The file did not arrive. Upload it again',
    FILE_SIZE_MISMATCH: 'The file size does not match. Upload it again',
    FILE_TYPE_MISMATCH: 'The content of the file does not match its type',
    FILE_IMAGE_INVALID: 'The image cannot be read or is too large',
    FILE_CONFIRMATION_RUNNING:
      'The file is still being checked. Try again in a moment',
    FILE_PURPOSE_MISMATCH: 'This file was uploaded for something else',
    FILE_NOT_CONFIRMED: 'The upload is not finished. Upload the file again',
    OWNS_WORKSPACES:
      'You own workspaces that have other people. Transfer the ownership or delete the workspace.',
    CANNOT_DELETE_SERVER_ADMIN:
      'A server admin cannot delete the account. The email has to leave the list of server admins first.',
    GENERAL: 'Something went wrong. Try again',
  },
} as const satisfies LocaleShape<typeof ukErrors>
