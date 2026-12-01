import { request } from './client'
import type { TodoCounts } from '../types/todo'

export function getTodoCounts(): Promise<TodoCounts> {
  return request<TodoCounts>('GET', '/api/admin/todo')
}
