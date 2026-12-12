export function getLabelStep(count: number, width: number, minLabelWidth: number) {
  if (count <= 0) return 1

  const slots = Math.max(1, Math.floor(width / minLabelWidth))

  return Math.ceil(count / slots)
}
