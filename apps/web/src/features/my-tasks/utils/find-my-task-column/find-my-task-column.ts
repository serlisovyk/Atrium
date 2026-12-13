import type { MyTaskBoardColumn } from '../../types'

export function findMyTaskColumn(columns: readonly MyTaskBoardColumn[], id: string) {
  return columns.find(({ status, cards }) => {
    return status.id === id || cards.some(({ task }) => task.id === id)
  })
}
