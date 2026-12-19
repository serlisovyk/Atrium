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

  selectTasks(params: SearchTasksParams): Promise<SearchTaskRow[]> {
    return this.prisma.db.$queryRaw<SearchTaskRow[]>(selectSearchTasks(params))
  }

  selectProjects(params: SearchQueryParams): Promise<SearchProjectRow[]> {
    return this.prisma.db.$queryRaw<SearchProjectRow[]>(selectSearchProjects(params))
  }

  selectComments(params: SearchWordsParams): Promise<SearchCommentRow[]> {
    return this.prisma.db.$queryRaw<SearchCommentRow[]>(selectSearchComments(params))
  }
}
