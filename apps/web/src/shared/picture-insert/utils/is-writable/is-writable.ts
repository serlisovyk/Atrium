export function isWritable({ disabled, readOnly }: HTMLTextAreaElement) {
  return !disabled && !readOnly
}
