import { Test } from '@nestjs/testing'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { FileCleanupRepository } from '@modules/platform/files/cleanup/file-cleanup.repository'
import { TextImagesService } from '@modules/tracker/text-images'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { WorkspaceAccessRepository } from '@modules/workspaces/access/workspace-access.repository'
import { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { fakePrisma } from '@tests/support/fake-prisma'
import { createStub } from '@tests/support/fakes/create-stub'
import { fakeStorage } from '@tests/support/fakes/fake-storage'

export async function createFileCleanupService(
  findReferencedIds: TextImagesService['findReferencedIds'],
) {
  const moduleRef = await Test.createTestingModule({
    providers: [
      FileCleanupService,
      FileCleanupRepository,
      WorkspaceAccessService,
      WorkspaceAccessRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: StorageService, useValue: fakeStorage },
      {
        provide: TextImagesService,
        useValue: createStub(TextImagesService, { findReferencedIds }),
      },
    ],
  }).compile()

  return moduleRef.get(FileCleanupService)
}
