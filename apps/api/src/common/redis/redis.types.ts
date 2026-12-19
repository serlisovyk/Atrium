export type PipelineResult = [Error | null, unknown]

export type PipelineResults = PipelineResult[] | null

export interface CounterState {
  hits: number
  ttlMs: number
}
