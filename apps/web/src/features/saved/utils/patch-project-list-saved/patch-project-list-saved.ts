import type { ProjectsResponse } from '@atrium/shared'

export function patchProjectListSaved(
  list: ProjectsResponse | undefined,
  projectId: string,
  isSaved: boolean,
) {
  if (!list) return list

  return {
    ...list,
    projects: list.projects.map((project) => {
      if (project.id !== projectId) return project

      return { ...project, isSaved }
    }),
  }
}
