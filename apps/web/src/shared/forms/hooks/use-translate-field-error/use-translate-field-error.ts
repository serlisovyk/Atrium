import { useTranslation } from 'react-i18next'
import { FIELD_ERROR_CODE } from '@atrium/shared'

export function useTranslateFieldError() {
  const { t } = useTranslation()

  return (message: string | undefined) => {
    if (!message) return

    const fieldErrorCode =
      Object.values(FIELD_ERROR_CODE).find((code) => code === message) ??
      FIELD_ERROR_CODE.INVALID

    return t(`errors.field.${fieldErrorCode}`)
  }
}
