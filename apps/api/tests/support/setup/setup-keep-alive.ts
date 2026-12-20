import http from 'node:http'

const agent = new http.Agent({ keepAlive: true })

const { request } = http

http.request = ((...args: Parameters<typeof request>) => {
  const [options] = args

  if (typeof options === 'object' && 'agent' in options && options.agent === false) {
    options.agent = agent
  }

  return request(...args)
}) as typeof request
