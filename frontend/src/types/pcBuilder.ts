export type IssueLevel = 'ERROR' | 'WARNING'

export interface PcSlot {
  slot: string
  label: string
  categoryIds: number[]
}

export interface PcPart {
  productId: number
  name: string
  sku: string
  price: number
  stock: number
  imageUrl: string | null
  attributes: Record<string, string>
  compatible: boolean
  reason: string | null
}

export interface PcBuildItem {
  productId: number
  quantity: number
}

export interface PcBuildIssue {
  level: IssueLevel
  message: string
  slots: string[]
}

export interface PcBuildCheckResult {
  estimatedWatt: number
  recommendedWatt: number
  total: number
  issues: PcBuildIssue[]
}

export interface PcBuildLine {
  productId: number
  name: string
  sku: string
  slot: string | null
  quantity: number
  price: number
  stock: number
  active: boolean
  imageUrl: string | null
}

export interface PcBuild {
  id: number
  name: string
  note: string | null
  template: boolean
  createdById: number | null
  createdByName: string | null
  createdAt: string
  updatedAt: string | null
  canEdit: boolean
  total: number
  lines: PcBuildLine[]
}

export interface PcBuildRequest {
  name: string
  note: string
  template: boolean
  items: PcBuildItem[]
}

export interface SelectedPart {
  key: number
  slot: string
  productId: number
  name: string
  sku: string
  price: number
  stock: number
  quantity: number
  imageUrl: string | null
}
