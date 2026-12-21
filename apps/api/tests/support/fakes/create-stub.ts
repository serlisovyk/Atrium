type Members<T> = { [Key in keyof T]?: T[Key] }

export function createStub<T extends object>(
  type: abstract new (...args: never[]) => T,
  members: Members<T> = {},
): T {
  const prototype: unknown = type.prototype

  if (typeof prototype !== 'object' || prototype === null) {
    throw new TypeError('The type has no prototype')
  }

  const stub: unknown = Object.create(prototype)

  if (!(stub instanceof type)) throw new TypeError('The stub is not an instance')

  for (const [name, value] of Object.entries(members)) {
    Object.defineProperty(stub, name, {
      value,
      writable: true,
      configurable: true,
      enumerable: true,
    })
  }

  return stub
}
