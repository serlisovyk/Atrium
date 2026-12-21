export type Row = Record<string, unknown>

export interface Args {
  where?: Row
  data?: Row
  select?: Row
  orderBy?: Row | Row[]
  skip?: number
  take?: number
  skipDuplicates?: boolean
  by?: string[]
  _sum?: Row
}

export interface CreateManyArgs extends Omit<Args, 'data'> {
  data?: Row[]
}

export interface ModelOptions {
  rows: object[]
  unique: string[][]
  defaults: () => Row
  enrich?: (row: Row) => Row
  onDelete?: (row: Row) => void
}
