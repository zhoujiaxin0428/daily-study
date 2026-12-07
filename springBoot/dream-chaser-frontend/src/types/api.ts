export interface Result<T> {
  code: number
  message: string
  data: T
}

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  password: string
}

export interface LoginResponse {
  id: number
  username: string
  token: string
}

export type UserRole = 'ADMIN' | 'USER'

export interface MemberUser {
  id: number
  username: string
  createTime: string | null
  role: string | null
}

export interface Task {
  id: number
  name: string
  completed: boolean
  userId: number
  createTime: string | null
  version: number | null
}

export interface TaskCreateRequest {
  name: string
}

export interface TaskUpdateRequest {
  name: string
  completed: boolean
  version: number
}

export interface TaskLockUpdateRequest {
  name: string
  completed: boolean
}

export type TaskSortField = 'createTime' | 'name'
export type SortOrder = 'asc' | 'desc'

export interface TaskPageQuery {
  page?: number
  pageSize?: number
  name?: string
  completed?: boolean | null
  sortField?: TaskSortField
  sortOrder?: SortOrder
}

export interface PageResult<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}

export class ApiError extends Error {
  status: number
  code: number

  constructor(message: string, status = 400, code = 400) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}
