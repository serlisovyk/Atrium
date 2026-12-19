import { useTranslation } from 'react-i18next'
import { useShowToast } from '@shared/toast'
import { useSaveTaskMutation } from '../../queries'

export function useSetTaskSaved(slug: string, projectKey: string) {
  const { t } = useTranslation()

  const showToast = useShowToast()

  const { setTaskSaved, isError } = useSaveTaskMutation(slug, projectKey)

  const setSaved = (taskId: string, isSaved: boolean) => {
    const errorKey = isSaved ? 'saved.saveError' : 'saved.removeError'

    setTaskSaved({ id: taskId, isSaved }, { onError: () => showToast(t(errorKey)) })
  }

  return { setSaved, isError }
}
