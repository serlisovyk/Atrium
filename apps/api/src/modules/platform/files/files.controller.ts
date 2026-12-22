import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import {
  CurrentWorkspace,
  NON_GUEST_ROLES,
  WorkspaceMember,
  type WorkspaceContext,
} from '@modules/workspaces/access'
import { RateLimit } from '@common/throttler'
import { FileLinksService } from './file-links.service'
import { FilesService } from './files.service'
import {
  CreateAccountFileRequestDto,
  CreateWorkspaceFileRequestDto,
  FileLinksRequestDto,
  FileParamsDto,
  WorkspaceFileParamsDto,
} from './files.dto'
import {
  FilesConfirmDocs,
  FilesConfirmInWorkspaceDocs,
  FilesCreateDocs,
  FilesCreateInWorkspaceDocs,
  FilesLinksInWorkspaceDocs,
  FilesTagDocs,
} from './files.swagger'
import { FILE_UPLOAD_RATE_LIMIT } from './files.constants'

@FilesTagDocs()
@Controller()
export class FilesController {
  constructor(
    private readonly filesService: FilesService,
    private readonly fileLinksService: FileLinksService,
  ) {}

  @FilesCreateDocs()
  @RateLimit(FILE_UPLOAD_RATE_LIMIT)
  @Post('files')
  create(@CurrentUser() user: AuthUser, @Body() body: CreateAccountFileRequestDto) {
    return this.filesService.createForAccount(user.id, body)
  }

  @FilesConfirmDocs()
  @HttpCode(HttpStatus.OK)
  @Post('files/:id/confirm')
  confirm(@CurrentUser() user: AuthUser, @Param() { id }: FileParamsDto) {
    return this.filesService.confirmForAccount(user.id, id)
  }

  @FilesCreateInWorkspaceDocs()
  @RateLimit(FILE_UPLOAD_RATE_LIMIT)
  @WorkspaceMember(...NON_GUEST_ROLES)
  @Post('workspaces/:slug/files')
  createInWorkspace(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() body: CreateWorkspaceFileRequestDto,
  ) {
    return this.filesService.createForWorkspace(context, user.id, body)
  }

  @FilesLinksInWorkspaceDocs()
  @WorkspaceMember(...NON_GUEST_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post('workspaces/:slug/files/links')
  linksInWorkspace(
    @CurrentWorkspace() context: WorkspaceContext,
    @Body() { ids }: FileLinksRequestDto,
  ) {
    return this.fileLinksService.listInWorkspace(context, ids)
  }

  @FilesConfirmInWorkspaceDocs()
  @WorkspaceMember(...NON_GUEST_ROLES)
  @HttpCode(HttpStatus.OK)
  @Post('workspaces/:slug/files/:id/confirm')
  confirmInWorkspace(
    @CurrentUser() user: AuthUser,
    @CurrentWorkspace() context: WorkspaceContext,
    @Param() { id }: WorkspaceFileParamsDto,
  ) {
    return this.filesService.confirmForWorkspace(context, user.id, id)
  }
}
