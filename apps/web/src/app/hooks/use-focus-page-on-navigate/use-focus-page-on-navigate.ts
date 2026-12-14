import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { focusPage } from '../../utils/focus-page'
import { isPageChange } from '../../utils/is-page-change'
import { isTaskDialogChange } from '../../utils/is-task-dialog-change'

export function useFocusPageOnNavigate() {
  const router = useRouter()

  useEffect(
    () =>
      router.subscribe('onRendered', (event) => {
        if (isPageChange(event) && !isTaskDialogChange(event)) focusPage()
      }),
    [router],
  )
}
