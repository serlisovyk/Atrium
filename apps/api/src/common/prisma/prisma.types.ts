import type { Prisma } from './generated/client'

export interface SelectQuery<Select> extends Record<string, unknown> {
  select: Select
}

export type DbClient<Model extends keyof Prisma.TransactionClient> = Pick<
  Prisma.TransactionClient,
  Model
>
