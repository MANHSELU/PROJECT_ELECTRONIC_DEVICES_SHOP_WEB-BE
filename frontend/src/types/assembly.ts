export interface AssemblyJobLine {
  orderDetailId: number
  name: string
  spec: string | null
  quantity: number
  lineType: 'STOCK' | 'CUSTOM' | null
  fulfillment: 'RESERVED' | 'TO_ORDER' | 'ARRIVED' | null
}

export interface AssemblyJob {
  orderId: number
  orderCode: string
  status: string
  customerName: string | null
  assignedTechnicianId: number | null
  assignedTechnicianName: string | null
  assemblyNote: string | null
  assemblyStartedAt: string | null
  assemblyFinishedAt: string | null
  createdAt: string
  lines: AssemblyJobLine[]
}

export interface ReportIssueRequest {
  orderDetailId: number
  quantity: number
  note: string
}
