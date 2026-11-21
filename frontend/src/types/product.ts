// Trạng thái tồn kho dùng cho StockBadge
export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'

// Dữ liệu tối thiểu để vẽ thẻ sản phẩm (worker khác sẽ mở rộng)
export interface ProductSummary {
  id: number
  name: string
  partNumber: string
  price: number
  imageUrl: string | null
  stockStatus: StockStatus
}
