import { request } from './client'
import type { AdminSettings, PublicSettings } from '../types/extras'

export function getPublicSettings(): Promise<PublicSettings> {
  return request<PublicSettings>('GET', '/api/settings/public')
}

export function getAdminSettings(): Promise<AdminSettings> {
  return request<AdminSettings>('GET', '/api/admin/settings')
}

export function updateAdminSettings(data: AdminSettings): Promise<AdminSettings> {
  return request<AdminSettings>('PATCH', '/api/admin/settings', data)
}
