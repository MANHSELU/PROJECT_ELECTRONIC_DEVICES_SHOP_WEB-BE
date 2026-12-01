import { request } from './client'
import type { OverviewPeriod, SaleOverview } from '../types/overview'

export function getOverview(period: OverviewPeriod, staffId: number | null): Promise<SaleOverview> {
  let url = '/api/admin/overview?period=' + period
  if (staffId !== null) {
    url = url + '&staffId=' + staffId
  }
  return request<SaleOverview>('GET', url)
}
