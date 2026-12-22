import { Injectable } from '@nestjs/common'
import type { UpdateProjectRequest } from '@atrium/shared'
import type { IconFile, LockedIcon } from '@modules/platform/files/icons'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { lockProject } from './projects.sql'
import {
  PROJECT_ICON_SELECT,
  PROJECT_LIST_SELECT,
  PROJECT_ORDER,
  PROJECT_REF_SELECT,
  PROJECT_WITH_ICON_SELECT,
} from './projects.constants'
import type {
  NewProject,
  ProjectIconRow,
  ProjectListRow,
  ProjectRefRow,
  ProjectWithIconRow,
} from './projects.types'
import { toVisibleProjectsWhere } from './access'
import {
  PROJECT_GUEST_ORDER,
  PROJECT_GUEST_SELECT,
} from './guests/project-guests.constants'
import type { ProjectGuestRow } from './guests/project-guests.types'

@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectVisible(
    context: WorkspaceContext,
    userId: string,
  ): Promise<ProjectListRow[]> {
    return this.prisma.db.project.findMany({
      where: toVisibleProjectsWhere(context, userId),
      select: PROJECT_LIST_SELECT,
      orderBy: [...PROJECT_ORDER],
    })
  }

  countOfWorkspace(workspaceId: string): Promise<number> {
    return this.prisma.db.project.count({ where: { workspaceId } })
  }

  async incrementTaskCounter(projectId: string): Promise<number> {
    const { taskCounter } = await this.prisma.db.project.update({
      where: { id: projectId },
      data: { taskCounter: { increment: 1 } },
      select: { taskCounter: true },
    })

    return taskCounter
  }

  async incrementSprintCounter(projectId: string): Promise<number> {
    const { sprintCounter } = await this.prisma.db.project.update({
      where: { id: projectId },
      data: { sprintCounter: { increment: 1 } },
      select: { sprintCounter: true },
    })

    return sprintCounter
  }

  async lock(projectId: string): Promise<void> {
    await this.prisma.db.$queryRaw(lockProject(projectId))
  }

  async selectIdsOfWorkspace(workspaceId: string): Promise<string[]> {
    const projects = await this.prisma.db.project.findMany({
      where: { workspaceId },
      select: { id: true },
    })

    return projects.map(({ id }) => id)
  }

  async selectIconFile(id: string): Promise<IconFile | null> {
    const project = await this.prisma.db.project.findUnique({
      where: { id },
      select: PROJECT_ICON_SELECT,
    })

    return project?.iconFile ?? null
  }

  selectIconFiles(workspaceId: string, ids: string[]): Promise<ProjectIconRow[]> {
    return this.prisma.db.project.findMany({
      where: { workspaceId, id: { in: ids } },
      select: PROJECT_ICON_SELECT,
    })
  }

  selectRefByKey(workspaceId: string, key: string): Promise<ProjectRefRow | null> {
    return this.prisma.db.project.findFirst({
      where: { workspaceId, key },
      select: PROJECT_REF_SELECT,
    })
  }

  async selectKeysIn(
    workspaceId: string,
    keys: readonly string[],
  ): Promise<string[]> {
    const rows = await this.prisma.db.project.findMany({
      where: { workspaceId, key: { in: [...keys] } },
      select: { key: true },
    })

    return rows.map(({ key }) => key)
  }

  insert(data: NewProject): Promise<ProjectWithIconRow> {
    return this.prisma.db.project.create({ data, select: PROJECT_WITH_ICON_SELECT })
  }

  update(id: string, changes: UpdateProjectRequest): Promise<ProjectWithIconRow> {
    return this.prisma.db.project.update({
      where: { id },
      data: changes,
      select: PROJECT_WITH_ICON_SELECT,
    })
  }

  updateArchivedAt(
    id: string,
    archivedAt: Date | null,
  ): Promise<ProjectWithIconRow> {
    return this.prisma.db.project.update({
      where: { id },
      data: { archivedAt },
      select: PROJECT_WITH_ICON_SELECT,
    })
  }

  delete(id: string): Promise<LockedIcon> {
    return this.prisma.db.project.delete({
      where: { id },
      select: { iconFileId: true },
    })
  }

  countGuestsOfProject(projectId: string): Promise<number> {
    return this.prisma.db.projectGuest.count({ where: { projectId } })
  }

  selectGuestsOfProject(projectId: string): Promise<ProjectGuestRow[]> {
    return this.prisma.db.projectGuest.findMany({
      where: { projectId },
      select: PROJECT_GUEST_SELECT,
      orderBy: [...PROJECT_GUEST_ORDER],
    })
  }

  insertGuest(projectId: string, membershipId: string): Promise<ProjectGuestRow> {
    return this.prisma.db.projectGuest.create({
      data: { projectId, membershipId },
      select: PROJECT_GUEST_SELECT,
    })
  }

  async deleteGuestOfUser(
    projectId: string,
    workspaceId: string,
    userId: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.projectGuest.deleteMany({
      where: { projectId, membership: { userId, workspaceId } },
    })

    return count > 0
  }

  async deleteGuestsOfUserInWorkspace(
    workspaceId: string,
    userId: string,
  ): Promise<void> {
    await this.prisma.db.projectGuest.deleteMany({
      where: { membership: { userId, workspaceId } },
    })
  }
}
