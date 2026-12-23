import { isPictureFile } from '@shared/utils/is-picture-file'

export function hasDraggedPicture(dataTransfer: DataTransfer) {
  return [...dataTransfer.items].some(isPictureFile)
}
