import { useTranslation } from 'react-i18next'
import { useShowToast } from '@shared/toast'
import { useSaveProjectMutation } from '../../queries'

export function useSetProjectSaved(slug: string, projectKey: string) {
  const { t } = useTranslation()

  const showToast = useShowToast()

  const { setProjectSaved, isError } = useSaveProjectMutation(slug, projectKey)

  const setSaved = (projectId: string, isSaved: boolean) => {
    const errorKey = isSaved ? 'saved.saveError' : 'saved.removeError'

    setProjectSaved(
      { id: projectId, isSaved },
      { onError: () => showToast(t(errorKey)) },
    )
  }

  return { setSaved, isError }
}
