interface GridLine {
  value: string
}

export function toGridCells(
  rows: readonly GridLine[],
  columns: readonly GridLine[],
) {
  return rows.flatMap((row) =>
    columns.map((column) => `${row.value}:${column.value}`),
  )
}
