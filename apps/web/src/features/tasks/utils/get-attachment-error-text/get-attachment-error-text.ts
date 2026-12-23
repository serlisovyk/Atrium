import type { TFunction } from 'i18next'
import { FILE_PURPOSE } from '@atrium/shared'
import { getUploadErrorText } from '@shared/upload'
import { AttachmentsLimitError } from '../attachments-limit-error'

export function getAttachmentErrorText(error: unknown, t: TFunction) {
  if (error instanceof AttachmentsLimitError) {
    return t('errors.form.TASK_ATTACHMENTS_LIMIT')
  }

  return getUploadErrorText(error, FILE_PURPOSE.ATTACHMENT, t)
}
