export function isPictureFile({ type }: Pick<File, 'type'>) {
  return type.startsWith('image/')
}
