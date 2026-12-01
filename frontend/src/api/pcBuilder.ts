import { request } from './client'
import type { PcBuild, PcBuildCheckResult, PcBuildItem, PcBuildRequest, PcPart, PcSlot } from '../types/pcBuilder'

export function getPcSlots(): Promise<PcSlot[]> {
  return request<PcSlot[]>('GET', '/api/admin/pc-builder/slots')
}

export function getPcParts(slot: string, keyword: string, selectedIds: number[]): Promise<PcPart[]> {
  let url = '/api/admin/pc-builder/parts?slot=' + encodeURIComponent(slot)
  if (keyword.trim() !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword.trim())
  }
  if (selectedIds.length > 0) {
    url = url + '&selected=' + selectedIds.join(',')
  }
  return request<PcPart[]>('GET', url)
}

export function checkPcBuild(items: PcBuildItem[]): Promise<PcBuildCheckResult> {
  return request<PcBuildCheckResult>('POST', '/api/admin/pc-builder/check', { items: items })
}

export function getPcBuilds(): Promise<PcBuild[]> {
  return request<PcBuild[]>('GET', '/api/admin/pc-builds')
}

export function getPcBuild(id: number): Promise<PcBuild> {
  return request<PcBuild>('GET', '/api/admin/pc-builds/' + id)
}

export function createPcBuild(data: PcBuildRequest): Promise<PcBuild> {
  return request<PcBuild>('POST', '/api/admin/pc-builds', data)
}

export function updatePcBuild(id: number, data: PcBuildRequest): Promise<PcBuild> {
  return request<PcBuild>('PUT', '/api/admin/pc-builds/' + id, data)
}

export function deletePcBuild(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/pc-builds/' + id)
}
