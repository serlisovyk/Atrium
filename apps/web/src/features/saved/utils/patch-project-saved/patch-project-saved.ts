import type { ProjectResponse } from '@atrium/shared'

export function patchProjectSaved(
  response: ProjectResponse | undefined,
  isSaved: boolean,
) {
  if (!response) return response

  return { ...response, project: { ...response.project, isSaved } }
}
