import type { ChartPoint } from '@ui/types'

const toNumber = (value: number) => Math.round(value * 100) / 100

export function buildLinePath(points: readonly (ChartPoint | null)[]) {
  let isDrawing = false

  const commands = points.map((point) => {
    if (!point) {
      isDrawing = false

      return ''
    }

    const command = `${isDrawing ? 'L' : 'M'}${toNumber(point.x)} ${toNumber(point.y)}`

    isDrawing = true

    return command
  })

  return commands.join('')
}
