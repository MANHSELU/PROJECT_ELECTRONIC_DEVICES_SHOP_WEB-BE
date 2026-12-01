import { request } from './client'
import type { AssemblyJob, ReportIssueRequest } from '../types/assembly'

export function getAssemblyJobs(): Promise<AssemblyJob[]> {
  return request<AssemblyJob[]>('GET', '/api/tech/jobs')
}

export function claimJob(orderId: number): Promise<AssemblyJob> {
  return request<AssemblyJob>('POST', '/api/tech/jobs/' + orderId + '/claim')
}

export function startJob(orderId: number): Promise<AssemblyJob> {
  return request<AssemblyJob>('POST', '/api/tech/jobs/' + orderId + '/start')
}

export function finishJob(orderId: number, note: string): Promise<AssemblyJob> {
  return request<AssemblyJob>('POST', '/api/tech/jobs/' + orderId + '/finish', { note: note })
}

export function reportJobIssue(orderId: number, data: ReportIssueRequest): Promise<AssemblyJob> {
  return request<AssemblyJob>('POST', '/api/tech/jobs/' + orderId + '/report-issue', data)
}
