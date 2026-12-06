export interface LastPageRedirectOptions {
  page: number
  pageCount: number
  isSettled: boolean
  replacePage: (page: number) => void
}
