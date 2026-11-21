import { request } from './client'
import type { NotificationPage } from '../types/notification'

export function getNotifications(page: number, size: number): Promise<NotificationPage> {
  return request<NotificationPage>('GET', '/api/notifications?page=' + page + '&size=' + size)
}

export function markNotificationRead(id: number): Promise<void> {
  return request<void>('PATCH', '/api/notifications/' + id + '/read')
}

export function markAllNotificationsRead(): Promise<void> {
  return request<void>('PATCH', '/api/notifications/read-all')
}
