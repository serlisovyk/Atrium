import type { BusEventMap, BusEventName } from '@shared/types'

export type BusEventHandler<Name extends BusEventName> = (
  payload: BusEventMap[Name],
) => unknown

export interface BusEventDescriptor<Name extends BusEventName> {
  value?: BusEventHandler<Name>
}
