import type { Project, SavedItem, Task } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const SAVED_PATH = '/api/v1/saved'

const WRITE_PATH_PATTERN = /^\/api\/v1\/saved\/(tasks|projects)\/([^/]+)$/

function toObjectId(item: SavedItem) {
  return item.kind === 'task' ? item.task.id : item.project.id
}

export function createSavedApi(initial: readonly SavedItem[] = []) {
  let items = [...initial]

  const savedTaskIds = new Set(
    initial.filter(({ kind }) => kind === 'task').map(toObjectId),
  )

  const savedProjectIds = new Set(
    initial.filter(({ kind }) => kind === 'project').map(toObjectId),
  )

  let isListFailing = false

  let isWriteFailing = false

  const writes: string[] = []

  const readList = (query: URLSearchParams) => {
    if (isListFailing) return errorResponse(500, 'INTERNAL')

    const kind = query.get('kind')

    const page = Number(query.get('page') ?? 1)

    const pageSize = Number(query.get('pageSize') ?? 50)

    const matching = items.filter((item) => !kind || item.kind === kind)

    return Response.json({
      items: matching.slice((page - 1) * pageSize, page * pageSize),
      total: matching.length,
      page,
      pageSize,
    })
  }

  const write = (request: Request, kind: string, id: string) => {
    writes.push(`${request.method} ${kind}/${id}`)

    if (isWriteFailing) return errorResponse(500, 'INTERNAL')

    const ids = kind === 'tasks' ? savedTaskIds : savedProjectIds

    if (request.method === 'PUT') ids.add(id)

    if (request.method === 'DELETE') {
      ids.delete(id)
      items = items.filter((item) => toObjectId(item) !== id)
    }

    return new Response(null, { status: 204 })
  }

  const answer = (request: Request) => {
    const { pathname, searchParams } = new URL(request.url)

    if (request.method === 'GET' && pathname === SAVED_PATH) {
      return readList(searchParams)
    }

    const match = WRITE_PATH_PATTERN.exec(pathname)

    if (match && (request.method === 'PUT' || request.method === 'DELETE')) {
      return write(request, match[1] ?? '', match[2] ?? '')
    }
  }

  const isTaskSaved = ({ id }: Task) => savedTaskIds.has(id)

  const isProjectSaved = ({ id }: Project) => savedProjectIds.has(id)

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  const failWrites = (isFailing: boolean) => {
    isWriteFailing = isFailing
  }

  return { answer, isTaskSaved, isProjectSaved, failList, failWrites, writes }
}

export function stubSavedApi(initial: readonly SavedItem[] = []) {
  const api = createSavedApi(initial)

  const fetchMock = stubFetchHandler((request) => {
    return api.answer(request) ?? errorResponse(404, 'NOT_FOUND')
  })

  return { fetchMock, ...api }
}
