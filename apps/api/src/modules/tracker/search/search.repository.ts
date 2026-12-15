import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { selectSearchProjects, selectSearchTasks } from './search.sql'
import type {
  SearchProjectRow,
  SearchQueryParams,
  SearchTaskRow,
  SearchTasksParams,
} from './search.types'

@Injectable()
export class SearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  findTasks(params: SearchTasksParams): Promise<SearchTaskRow[]> {
    return this.prisma.db.$queryRaw<SearchTaskRow[]>(selectSearchTasks(params))
  }

  findProjects(params: SearchQueryParams): Promise<SearchProjectRow[]> {
    return this.prisma.db.$queryRaw<SearchProjectRow[]>(selectSearchProjects(params))
  }
}
