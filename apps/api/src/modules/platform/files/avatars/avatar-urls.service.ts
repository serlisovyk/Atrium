import { Injectable } from '@nestjs/common'
import { FileLinksService } from '../file-links.service'
import type {
  AvatarFile,
  ToAvatarUrl,
  WithAvatarFile,
  WithAvatarUrl,
} from './avatar-urls.types'

@Injectable()
export class AvatarUrlsService {
  constructor(private readonly fileLinksService: FileLinksService) {}

  async createLookup(files: readonly (AvatarFile | null)[]): Promise<ToAvatarUrl> {
    const present = files.filter((file) => file !== null)

    const distinct = new Map(present.map((file) => [file.id, file]))

    const links = await this.fileLinksService.createLinks([...distinct.values()])

    const urls = new Map(links.map(({ id, url }) => [id, url]))

    return (file) => (file ? (urls.get(file.id) ?? null) : null)
  }

  async replaceFiles<Row extends WithAvatarFile>(
    rows: readonly Row[],
  ): Promise<WithAvatarUrl<Row>[]> {
    const toAvatarUrl = await this.createLookup(rows.map((row) => row.avatarFile))

    return rows.map(({ avatarFile, ...rest }) => ({
      ...rest,
      avatarUrl: toAvatarUrl(avatarFile),
    }))
  }

  async replaceFile<Row extends WithAvatarFile>(
    row: Row,
  ): Promise<WithAvatarUrl<Row>> {
    const { avatarFile, ...rest } = row

    const toAvatarUrl = await this.createLookup([avatarFile])

    return { ...rest, avatarUrl: toAvatarUrl(avatarFile) }
  }
}
