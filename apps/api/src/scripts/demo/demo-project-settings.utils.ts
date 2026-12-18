import type { StatusColor } from '@atrium/shared'
import { ProjectsService } from '@modules/tracker/projects'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskTimerService } from '@modules/tracker/tasks/timer'
import { MS_PER_MINUTE } from '@shared/constants'
import {
  findProjectContext,
  loadDemoStatuses,
  takeDemoTask,
} from './demo-projects.utils'
import { DATE_ONLY_LENGTH } from './demo.constants'
import type { DemoProject } from './demo.types'

function takeStatusId(project: DemoProject, name: string): string {
  const id = project.statuses.get(name)

  if (!id) throw new Error(`The demo status "${name}" does not exist`)

  return id
}

export async function enableDemoSprints(
  project: DemoProject,
  who: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo
    .get(ProjectsService)
    .update(context, id, project.key, { sprintsEnabled: true })
}

export async function archiveDemoProject(
  project: DemoProject,
  who: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo.get(ProjectsService).archive(context, id, project.key)
}

export async function deleteDemoProject(
  project: DemoProject,
  who: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo
    .get(ProjectsService)
    .delete(context, id, project.key, { key: project.key })
}

export async function restyleDemoStatus(
  project: DemoProject,
  who: string,
  from: string,
  name: string,
  color?: StatusColor,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo
    .get(StatusesService)
    .update(context, id, project.key, takeStatusId(project, from), { name, color })

  await loadDemoStatuses(project)
}

export async function removeDemoStatus(
  project: DemoProject,
  who: string,
  name: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo
    .get(StatusesService)
    .remove(context, id, project.key, takeStatusId(project, name), undefined)

  await loadDemoStatuses(project)
}

export async function startDemoTimer(
  project: DemoProject,
  who: string,
  title: string,
  minutesAgo: number,
): Promise<void> {
  const { demo } = project

  const context = await findProjectContext(project, who)

  const person = demo.registry.person(who)

  const { number } = takeDemoTask(project, title)

  const startedAt = new Date(Date.now() - minutesAgo * MS_PER_MINUTE)

  await demo.get(TaskTimerService).start(context, person.id, project.key, number, {
    date: startedAt.toISOString().slice(0, DATE_ONLY_LENGTH),
  })

  await demo.datesRepository.shiftTimerBack(person.id, minutesAgo)
}
