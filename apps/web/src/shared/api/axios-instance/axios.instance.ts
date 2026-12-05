import axios from 'axios'
import { API_CONFIG } from '../constants'
import { attachInterceptors } from './axios.interceptors'

export const API = axios.create(API_CONFIG)

attachInterceptors(API)
