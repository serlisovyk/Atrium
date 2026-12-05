import type { AxiosRequestConfig } from 'axios'
import type { ZodType } from 'zod'
import { apiClient } from '../api-client'

export class BaseService {
  protected async get<Data>(
    url: string,
    schema: ZodType<Data>,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await apiClient.get<unknown>(url, config)

    return schema.parse(data)
  }

  protected async post<Data>(
    url: string,
    schema: ZodType<Data>,
    payload?: unknown,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await apiClient.post<unknown>(url, payload, config)

    return schema.parse(data)
  }

  protected async patch<Data>(
    url: string,
    schema: ZodType<Data>,
    payload?: unknown,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await apiClient.patch<unknown>(url, payload, config)

    return schema.parse(data)
  }

  protected async delete<Data>(
    url: string,
    schema: ZodType<Data>,
    config?: AxiosRequestConfig,
  ) {
    const { data } = await apiClient.delete<unknown>(url, config)

    return schema.parse(data)
  }
}
