export function toRect(
  left: number,
  top: number,
  width: number,
  height: number,
): DOMRect {
  const rect = {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  }

  return { ...rect, toJSON: () => rect }
}
