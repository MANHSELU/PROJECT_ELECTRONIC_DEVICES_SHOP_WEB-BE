import type { ProductDetail, ProductSummary } from '../types/product'

const STORAGE_KEY = 'neonrig_recently_viewed'
const MAX_ITEMS = 8

function isValidSummary(item: unknown): boolean {
  if (item === null || typeof item !== 'object') {
    return false
  }
  const product = item as ProductSummary
  if (typeof product.id !== 'number') {
    return false
  }
  if (typeof product.name !== 'string') {
    return false
  }
  if (typeof product.price !== 'number') {
    return false
  }
  return true
}

export function getRecentlyViewed(): ProductSummary[] {
  let text: string | null = null
  try {
    text = localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    return []
  }
  if (text === null || text === '') {
    return []
  }

  let data: unknown = null
  try {
    data = JSON.parse(text)
  } catch (error) {
    return []
  }
  if (!Array.isArray(data)) {
    return []
  }

  const result: ProductSummary[] = []
  for (const item of data) {
    if (isValidSummary(item)) {
      result.push(item as ProductSummary)
    }
  }
  return result
}

function saveList(list: ProductSummary[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch (error) {
    return
  }
}

function buildSummary(product: ProductDetail): ProductSummary {
  let thumbnail: string | null = null
  if (product.images && product.images.length > 0) {
    thumbnail = product.images[0].url
  }
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    partNumber: product.partNumber,
    manufacturer: product.manufacturer,
    price: product.price,
    stockStatus: product.stockStatus,
    thumbnail: thumbnail,
    category: product.category,
  }
}

export function addRecentlyViewed(product: ProductDetail) {
  const oldList = getRecentlyViewed()
  const newList: ProductSummary[] = [buildSummary(product)]
  for (const item of oldList) {
    if (item.id !== product.id && newList.length < MAX_ITEMS) {
      newList.push(item)
    }
  }
  saveList(newList)
}

export function clearRecentlyViewed() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch (error) {
    return
  }
}
