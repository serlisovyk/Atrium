import type { ModelName } from '../schema'
import type { TableName } from '../store'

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

export type GeneratedField = 'id' | 'createdAt' | 'updatedAt'

export interface ModelConfig {
  table: TableName
  unique: string[][]
  generate?: GeneratedField[]
  defaults?: () => Row
  fields?: string[]
}

export type OnDelete = 'Cascade' | 'SetNull' | 'Restrict' | 'NoAction'

export interface Cascade {
  parent: ModelName
  child: ModelName
  foreignKey: string
  onDelete: OnDelete
}

export interface Relation {
  kind: 'one' | 'many' | 'referrer'
  target: ModelName
  key: string
}
