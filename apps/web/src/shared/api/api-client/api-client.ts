import axios from 'axios'
import { API_CONFIG } from '../constants'
import { attachBearer, createUnauthorizedHandler } from './utils'

export const apiClient = axios.create(API_CONFIG)

apiClient.interceptors.request.use(attachBearer)
apiClient.interceptors.response.use(undefined, createUnauthorizedHandler(apiClient))
