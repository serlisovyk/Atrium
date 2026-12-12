import { matchQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { API_QUERY_KEYS, ROUTES } from '@shared/config'
import { useShowToast } from '@shared/toast'

const workspaceRoute = getRouteApi('/_shell/workspaces/$slug')

export function useLeaveLostWorkspace() {
  const { t } = useTranslation()

  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { slug } = workspaceRoute.useParams()

  const showToast = useShowToast()

  useEffect(() => {
    const workspaceKey = API_QUERY_KEYS.workspace(slug)

    let hasLeft = false

    const leave = async () => {
      if (hasLeft) return

      hasLeft = true

      showToast(t('workspaces.lost'))

      await navigate({ to: ROUTES.HOME, replace: true })

      queryClient.removeQueries({ queryKey: workspaceKey })

      await queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.WORKSPACES })
    }

    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'error') return

      if (!matchQuery({ queryKey: workspaceKey, exact: true }, event.query)) return

      if (parseApiError(event.action.error).code !== ERROR_CODE.NOT_FOUND) return

      void leave()
    })
  }, [slug, t, navigate, queryClient, showToast])
}
