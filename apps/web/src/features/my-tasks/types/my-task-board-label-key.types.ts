import type { ParseKeys } from 'i18next'

export type MyTaskBoardLabelKey = Extract<
  ParseKeys,
  `myTasks.board.columns.${string}`
>
