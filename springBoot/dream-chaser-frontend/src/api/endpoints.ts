import { http, unwrapResult } from './http'
import type {
  LoginRequest,
  LoginResponse,
  MemberUser,
  PageResult,
  RegisterRequest,
  Result,
  Task,
  TaskCreateRequest,
  TaskLockUpdateRequest,
  TaskPageQuery,
  TaskUpdateRequest,
} from '@/types/api'

export const authApi = {
  login(payload: LoginRequest): Promise<LoginResponse> {
    return unwrapResult(http.post<Result<LoginResponse>>('/users/login', payload))
  },

  register(payload: RegisterRequest): Promise<boolean> {
    return unwrapResult(http.post<Result<boolean>>('/users/register', payload))
  },
}

export const taskApi = {
  getAll(): Promise<Task[]> {
    return unwrapResult(http.get<Result<Task[]>>('/tasks'))
  },

  getPage(query: TaskPageQuery): Promise<PageResult<Task>> {
    const params: Record<string, string | number | boolean> = {
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 10,
      sortField: query.sortField ?? 'createTime',
      sortOrder: query.sortOrder ?? 'desc',
    }
    if (query.name && query.name.trim()) {
      params.name = query.name.trim()
    }
    if (query.completed !== null && query.completed !== undefined) {
      params.completed = query.completed
    }
    return unwrapResult(http.get<Result<PageResult<Task>>>('/tasks/page', { params }))
  },

  create(payload: TaskCreateRequest): Promise<Task> {
    return unwrapResult(http.post<Result<Task>>('/tasks', payload))
  },

  update(id: number, payload: TaskUpdateRequest): Promise<boolean> {
    return unwrapResult(http.put<Result<boolean>>(`/tasks/${id}`, payload))
  },

  forceUpdate(id: number, payload: TaskLockUpdateRequest): Promise<boolean> {
    return unwrapResult(http.put<Result<boolean>>(`/tasks/${id}/lock`, payload))
  },

  remove(id: number): Promise<boolean> {
    return unwrapResult(http.delete<Result<boolean>>(`/tasks/${id}`))
  },
}

export const memberApi = {
  getAll(): Promise<MemberUser[]> {
    return unwrapResult(http.get<Result<MemberUser[]>>('/admin/users'))
  },
}
