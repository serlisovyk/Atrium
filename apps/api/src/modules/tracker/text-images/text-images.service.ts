import { Injectable } from '@nestjs/common'
import type { ProjectVisibility } from '@modules/tracker/projects/access'
import { TextImagesRepository } from './text-images.repository'

@Injectable()
export class TextImagesService {
  constructor(private readonly textImagesRepository: TextImagesRepository) {}

  async findReferencedIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) return []

    return this.textImagesRepository.selectReferencedIds(ids)
  }

  async findVisibleIds(
    visibility: ProjectVisibility,
    userId: string,
    ids: string[],
  ): Promise<string[]> {
    if (ids.length === 0) return []

    return this.textImagesRepository.selectVisibleIds({ visibility, userId, ids })
  }
}
