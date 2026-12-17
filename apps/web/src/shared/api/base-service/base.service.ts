import type { AxiosRequestConfig } from 'axios'
import type { ZodType } from 'zod'
import { API } from '../axios-instance'

export class BaseService {
  protected async get<Data>(
    url: string,
    schema: ZodType<Data>,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await API.get<unknown>(url, config)

    return schema.parse(data)
  }

  protected async post<Data>(
    url: string,
    schema: ZodType<Data>,
    payload?: unknown,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await API.post<unknown>(url, payload, config)

    return schema.parse(data)
  }

  protected async put<Data>(
    url: string,
    schema: ZodType<Data>,
    payload?: unknown,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await API.put<unknown>(url, payload, config)

    return schema.parse(data)
  }

  protected async patch<Data>(
    url: string,
    schema: ZodType<Data>,
    payload?: unknown,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await API.patch<unknown>(url, payload, config)

    return schema.parse(data)
  }

  protected async delete<Data>(
    url: string,
    schema: ZodType<Data>,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await API.delete<unknown>(url, config)

    return schema.parse(data)
  }
}
