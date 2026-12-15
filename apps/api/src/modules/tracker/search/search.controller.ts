import { Controller, Get, Query } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { SearchService } from './search.service'
import { SearchQueryDto } from './search.dto'
import { SearchDocs, SearchTagDocs } from './search.swagger'

@SearchTagDocs()
@Controller('workspaces/:slug/search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @SearchDocs()
  @WorkspaceMember()
  @Get()
  search(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Query() query: SearchQueryDto,
  ) {
    return this.searchService.search(context, user.id, query)
  }
}
