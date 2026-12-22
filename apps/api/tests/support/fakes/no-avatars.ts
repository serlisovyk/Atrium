import { AvatarUrlsService, type AvatarFile } from '@modules/platform/files/avatars'
import { FileLinksService } from '@modules/platform/files/file-links.service'

export const NO_AVATARS_PROVIDERS = [
  AvatarUrlsService,
  {
    provide: FileLinksService,
    useValue: {
      createUrlLookup: () =>
        Promise.resolve((file: AvatarFile | null) => file?.id ?? null),
    },
  },
]
