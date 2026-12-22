import { isAxiosError } from 'axios'
import type { TFunction } from 'i18next'
import { FILE_RULES, type FilePurpose } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { toFormErrorKind } from '@shared/forms'
import { toMegabytes } from '../to-megabytes'
import { UploadError } from '../upload-error'

export function getUploadErrorText(
  error: unknown,
  purpose: FilePurpose,
  t: TFunction,
): string {
  if (error instanceof UploadError) {
    const size = toMegabytes(FILE_RULES[purpose].sizeMax)

    return t(`upload.errors.${error.kind}`, { size })
  }

  if (isAxiosError(error) && !error.response) return t('upload.errors.network')

  const kind = toFormErrorKind(parseApiError(error).code)

  return t(`errors.form.${kind}`)
}
