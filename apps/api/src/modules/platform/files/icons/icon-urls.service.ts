import { Injectable } from '@nestjs/common'
import { FileLinksService } from '../file-links.service'
import type { ToFileUrl } from '../files.types'
import type { IconFile, WithIconFile, WithIconUrl } from './icon-urls.types'

@Injectable()
export class IconUrlsService {
  constructor(private readonly fileLinksService: FileLinksService) {}

  createLookup(files: readonly (IconFile | null)[]): Promise<ToFileUrl> {
    return this.fileLinksService.createUrlLookup(files)
  }

  async replaceFiles<Row extends WithIconFile>(
    rows: readonly Row[],
  ): Promise<WithIconUrl<Row>[]> {
    const toIconUrl = await this.createLookup(rows.map((row) => row.iconFile))

    return rows.map(({ iconFile, ...rest }) => ({
      ...rest,
      iconUrl: toIconUrl(iconFile),
    }))
  }

  async replaceFile<Row extends WithIconFile>(row: Row): Promise<WithIconUrl<Row>> {
    const { iconFile, ...rest } = row

    const toIconUrl = await this.createLookup([iconFile])

    return { ...rest, iconUrl: toIconUrl(iconFile) }
  }
}
