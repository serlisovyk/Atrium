import { useTranslation } from 'react-i18next'
import { useShowToast } from '@shared/toast'
import { useWorkspace } from '@features/workspaces'
import { useWatchTaskMutation } from '../../queries'

export function useWatchTask(projectKey: string) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()

  const { setTaskWatched } = useWatchTaskMutation(slug, projectKey)

  const setWatching = (number: number, isWatching: boolean) => {
    const errorKey = isWatching ? 'watching.watchError' : 'watching.unwatchError'

    setTaskWatched({ number, isWatching }, { onError: () => showToast(t(errorKey)) })
  }

  return { setWatching }
}
