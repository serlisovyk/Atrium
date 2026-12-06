export interface SelectQuery<Select> extends Record<string, unknown> {
  select: Select
}
