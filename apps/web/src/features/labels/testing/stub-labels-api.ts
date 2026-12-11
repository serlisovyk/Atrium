import {
  createLabelRequestSchema,
  updateLabelRequestSchema,
  type Label,
  type Project,
  type Task,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT, SECOND_PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { LABELS } from './label.fixture'

const LABELS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/labels(?:\/([^/]+))?$/

interface StubLabelsApiOptions {
  labels?: readonly Label[]
  tasks?: readonly Task[]
}

function sortLabels(labels: readonly Label[]) {
  return labels.toSorted((first, second) => {
    return (
      first.name.localeCompare(second.name, 'en', { sensitivity: 'base' }) ||
      first.id.localeCompare(second.id)
    )
  })
}

function isNameTaken(labels: readonly Label[], name: string, exceptId?: string) {
  return labels.some((label) => {
    return label.id !== exceptId && label.name.toLowerCase() === name.toLowerCase()
  })
}

export function stubLabelsApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubLabelsApiOptions = {},
) {
  const { labels: initialLabels = LABELS, tasks } = options

  const tasksApi = stubTasksApi(workspace, projects, { tasks })

  let labels = [...initialLabels]

  let areLabelsFailing = false

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const match = LABELS_PATH_PATTERN.exec(pathname)

    if (!match) return tasksApi.fetchMock(request)

    const [, key = '', labelId] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'GET') {
      if (areLabelsFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ labels: sortLabels(labels) })
    }

    if (workspace.role === 'guest') return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (request.method === 'POST') {
      const body = createLabelRequestSchema.parse(await request.clone().json())

      if (isNameTaken(labels, body.name)) {
        return errorResponse(409, 'CONFLICT', { name: 'NAME_TAKEN' })
      }

      const label: Label = { ...body, id: crypto.randomUUID() }

      labels = [...labels, label]

      return Response.json({ label }, { status: 201 })
    }

    const current = labels.find(({ id }) => id === labelId)

    if (!current) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'DELETE') {
      labels = labels.filter(({ id }) => id !== current.id)

      return new Response(null, { status: 204 })
    }

    const changes = updateLabelRequestSchema.parse(await request.clone().json())

    if (
      changes.name !== undefined &&
      isNameTaken(labels, changes.name, current.id)
    ) {
      return errorResponse(409, 'CONFLICT', { name: 'NAME_TAKEN' })
    }

    const changed: Label = { ...current, ...changes }

    labels = labels.map((label) => (label.id === current.id ? changed : label))

    return Response.json({ label: changed })
  })

  const failLabels = (isFailing: boolean) => {
    areLabelsFailing = isFailing
  }

  const addLabel = (label: Label) => {
    labels = [...labels, label]
  }

  const removeLabel = (labelId: string) => {
    labels = labels.filter(({ id }) => id !== labelId)
  }

  const replaceLabel = (label: Label) => {
    labels = labels.map((item) => (item.id === label.id ? label : item))
  }

  return {
    fetchMock,
    failLabels,
    addLabel,
    removeLabel,
    replaceLabel,
    rejectTaskLabels: tasksApi.rejectLabels,
  }
}
