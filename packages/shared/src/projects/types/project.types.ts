import type { z } from 'zod'
import type {
  createProjectRequestSchema,
  projectResponseSchema,
  projectSchema,
  projectsResponseSchema,
} from '@/projects/schemas'

export type Project = z.infer<typeof projectSchema>

export type CreateProjectRequest = z.infer<typeof createProjectRequestSchema>

export type ProjectResponse = z.infer<typeof projectResponseSchema>

export type ProjectsResponse = z.infer<typeof projectsResponseSchema>
