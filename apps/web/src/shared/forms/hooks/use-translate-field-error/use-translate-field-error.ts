import { useTranslation } from 'react-i18next'
import { FIELD_ERROR_CODE } from '@atrium/shared'
import { UPLOADING_ERROR_CODE } from '../../constants'

export function useTranslateFieldError() {
  const { t } = useTranslation()

  return (message: string | undefined) => {
    if (!message) return

    if (message === UPLOADING_ERROR_CODE) {
      return t(`errors.field.${UPLOADING_ERROR_CODE}`)
    }

    const fieldErrorCode =
      Object.values(FIELD_ERROR_CODE).find((code) => code === message) ??
      FIELD_ERROR_CODE.INVALID

    return t(`errors.field.${fieldErrorCode}`)
  }
}
