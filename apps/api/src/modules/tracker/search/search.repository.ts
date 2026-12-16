import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import {
  selectSearchComments,
  selectSearchProjects,
  selectSearchTasks,
} from './search.sql'
import type {
  SearchCommentRow,
  SearchProjectRow,
  SearchQueryParams,
  SearchTaskRow,
  SearchTasksParams,
  SearchWordsParams,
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

  findComments(params: SearchWordsParams): Promise<SearchCommentRow[]> {
    return this.prisma.db.$queryRaw<SearchCommentRow[]>(selectSearchComments(params))
  }
}
