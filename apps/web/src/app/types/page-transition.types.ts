export interface TransitionLocation {
  pathname: string
}

export interface LocationChange {
  fromLocation?: TransitionLocation
  toLocation?: TransitionLocation
  pathChanged: boolean
}
