import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { FILE_LINKS_MAX } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { PICTURE_LINKS_STALE_TIME_MS } from '../constants'
import { fileLinksService } from '../file-links-service'

export function usePictureLinksQuery(slug: string, ids: readonly string[]) {
  const { data, isPending, isPlaceholderData } = useQuery({
    queryKey: API_QUERY_KEYS.fileLinks(slug, ids),
    queryFn: async () => {
      const requests = []

      for (let start = 0; start < ids.length; start += FILE_LINKS_MAX) {
        const chunk = ids.slice(start, start + FILE_LINKS_MAX)

        requests.push(fileLinksService.listLinks(slug, chunk))
      }

      const responses = await Promise.all(requests)

      return responses.flatMap(({ links }) => links)
    },
    staleTime: PICTURE_LINKS_STALE_TIME_MS,
    refetchInterval: PICTURE_LINKS_STALE_TIME_MS,
    placeholderData: keepPreviousData,
  })

  const isLoading = isPending || isPlaceholderData

  return { links: data, isPending: isLoading }
}
