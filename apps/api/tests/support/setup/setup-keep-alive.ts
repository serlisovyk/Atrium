import http from 'node:http'

const agent = new http.Agent({ keepAlive: true })

function usesNoAgent(options: unknown): options is { agent: false } {
  return (
    typeof options === 'object' &&
    options !== null &&
    'agent' in options &&
    options.agent === false
  )
}

http.request = new Proxy(http.request, {
  apply(target, thisArg, args: unknown[]) {
    const [options] = args

    if (usesNoAgent(options)) Object.assign(options, { agent })

    const request: unknown = Reflect.apply(target, thisArg, args)

    return request
  },
})
