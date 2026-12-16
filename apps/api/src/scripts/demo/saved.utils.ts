import { tasksQuerySchema } from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { TasksReadService } from '@modules/tracker/tasks'
import { findDemoContext } from './demo-workspaces.utils'
import { SAVED_WORKSPACE_KEY } from './saved.constants'
import type { DemoContext } from './demo.types'
import type { DemoSavedProject, DemoSavedTask } from './saved.types'

async function findContext(demo: DemoContext, personKey: string) {
  const person = demo.registry.person(personKey)

  const workspace = demo.registry.workspace(SAVED_WORKSPACE_KEY)

  const context = await findDemoContext(demo, person, workspace.slug)

  return { person, context }
}

export async function findDemoProjectId(
  demo: DemoContext,
  saved: DemoSavedProject,
): Promise<string> {
  const { person: personKey, project: key } = saved

  const { person, context } = await findContext(demo, personKey)

  const { projects } = await demo.get(ProjectsService).list(context, person.id)

  const project = projects.find((candidate) => candidate.key === key)

  if (!project) throw new Error(`The demo project "${key}" does not exist`)

  return project.id
}

export async function findDemoTaskId(
  demo: DemoContext,
  saved: DemoSavedTask,
): Promise<string> {
  const { person: personKey, project: key, title } = saved

  const { person, context } = await findContext(demo, personKey)

  const query = tasksQuerySchema.parse({ search: title })

  const { tasks } = await demo
    .get(TasksReadService)
    .list(context, person.id, key, query)

  const task = tasks.find((candidate) => candidate.title === title)

  if (!task) throw new Error(`The demo task "${title}" does not exist`)

  return task.id
}
