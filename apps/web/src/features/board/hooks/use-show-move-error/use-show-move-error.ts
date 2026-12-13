import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { toFormErrorKind } from '@shared/forms'
import { useShowToast } from '@shared/toast'
import type { BoardMoveErrorKey } from '../../types'

export function useShowMoveError() {
  const { t } = useTranslation()

  const showToast = useShowToast()

  const showMoveError = (key: BoardMoveErrorKey) => {
    return (error: unknown) => {
      const kind = toFormErrorKind(parseApiError(error).code)

      showToast(t(key, { reason: t(`errors.form.${kind}`) }))
    }
  }

  return { showMoveError }
}
