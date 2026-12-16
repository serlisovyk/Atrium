import type { z } from 'zod'
import type {
  createProjectRequestSchema,
  deleteProjectRequestSchema,
  projectListItemSchema,
  projectResponseSchema,
  projectSchema,
  projectsResponseSchema,
  projectWithSavedSchema,
  updateProjectRequestSchema,
} from '@/projects/schemas'

export type Project = z.infer<typeof projectSchema>

export type ProjectListItem = z.infer<typeof projectListItemSchema>

export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>

export type UpdateProjectRequest = z.infer<typeof updateProjectRequestSchema>

export type DeleteProjectRequest = z.infer<typeof deleteProjectRequestSchema>

export type ProjectResponse = z.infer<typeof projectResponseSchema>

export type ProjectsResponse = z.infer<typeof projectsResponseSchema>

export type ProjectWithSaved = z.infer<typeof projectWithSavedSchema>
