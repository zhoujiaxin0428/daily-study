import axios, { AxiosError } from 'axios'
import { ApiError, type Result } from '@/types/api'

export const TOKEN_KEY = 'dc_member_token'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Result<unknown>>) => {
    if (!error.response) {
      return Promise.reject(new ApiError('网络连接异常，请稍后重试', 0, 0))
    }
    const status = error.response.status
    const body = error.response.data
    const message =
      (body && typeof body.message === 'string' && body.message) ||
      (status === 401
        ? '登录已过期，请重新登录'
        : status >= 500
          ? '服务暂时不可用，请稍后重试'
          : '请求失败，请稍后重试')

    if (status === 401) {
      window.dispatchEvent(new CustomEvent('dreamchaser:unauthorized', { detail: message }))
    }

    return Promise.reject(new ApiError(message, status, body?.code ?? status))
  },
)

export async function unwrapResult<T>(promise: Promise<{ data: Result<T> }>): Promise<T> {
  const res = await promise
  const body = res.data
  if (body.code !== 200) {
    throw new ApiError(body.message || '操作失败', body.code, body.code)
  }
  return body.data
}
