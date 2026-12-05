import axios from 'axios'
import { API_CONFIG } from '../constants'
import { attachBearer } from './utils'

export const apiClient = axios.create(API_CONFIG)

apiClient.interceptors.request.use(attachBearer)
