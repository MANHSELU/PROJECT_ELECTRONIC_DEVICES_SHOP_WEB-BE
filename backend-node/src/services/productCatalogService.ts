import { findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { isBlank } from '../utils/inputRules.ts'
import { collectWithDescendants, findCategoryPath } from './categoryService.ts'
import { getLowStockThreshold } from './settingsService.ts'

const MAX_PAGE_SIZE = 48
const TOP_PRODUCT_LIMIT = 8
const PRODUCT_SQL = 'SELECT p.*, c.category_name FROM products p JOIN category c ON c.category_id = p.category_id'

const SORTS: Record<string, string> = {
  newest: 'p.created_at DESC',
  price_asc: 'p.product_price ASC',
  price_desc: 'p.product_price DESC',
  name_asc: 'p.product_name ASC',
  name_desc: 'p.product_name DESC',
  best_selling: 'p.sold_count DESC, p.created_at DESC',
}

export interface ProductSearch {
  keyword: string | null
  categoryId: number | null
  manufacturers: string[]
  minPrice: number | null
  maxPrice: number | null
  inStock: boolean | null
  attributes: { name: string; values: string[] }[]
  sort: string
  page: number
  size: number
}

function toStockStatus(quantity: number, lowStockThreshold: number): string {
  if (quantity <= 0) {
    return 'OUT_OF_STOCK'
  }
  if (quantity <= lowStockThreshold) {
    return 'LOW_STOCK'
  }
  return 'IN_STOCK'
}

function toCategoryRef(category: Row) {
  return { id: category.category_id, name: category.category_name }
}

async function loadThumbnails(products: Row[]): Promise<Map<number, string>> {
  const thumbnails = new Map<number, string>()
  if (products.length === 0) {
    return thumbnails
  }
  const ids = products.map((product) => product.product_id)
  const images = await findAll('SELECT product_id, img_url FROM images WHERE product_id IN (?) ORDER BY image_id ASC', [ids])
  for (const image of images) {
    if (!thumbnails.has(image.product_id)) {
      thumbnails.set(image.product_id, image.img_url)
    }
  }
  return thumbnails
}

async function toListItems(products: Row[]) {
  const thumbnails = await loadThumbnails(products)
  const lowStockThreshold = await getLowStockThreshold()
  const items = []
  for (const product of products) {
    items.push({
      id: product.product_id,
      sku: product.sku,
      name: product.product_name,
      partNumber: product.part_number,
      manufacturer: product.manufacturer,
      price: product.product_price,
      stockStatus: toStockStatus(product.quantity, lowStockThreshold),
      thumbnail: thumbnails.get(product.product_id) ?? null,
      category: toCategoryRef(product),
    })
  }
  return items
}

async function buildCondition(search: ProductSearch): Promise<{ where: string; params: any[] }> {
  let where = ' WHERE p.is_active = true'
  const params: any[] = []
  if (search.keyword !== null && !isBlank(search.keyword)) {
    const like = '%' + search.keyword.trim() + '%'
    where += ' AND (p.product_name LIKE ? OR p.part_number LIKE ? OR p.sku LIKE ? OR p.manufacturer LIKE ?)'
    params.push(like, like, like, like)
  }
  if (search.categoryId !== null) {
    where += ' AND p.category_id IN (?)'
    params.push(await collectWithDescendants(search.categoryId))
  }
  if (search.manufacturers.length > 0) {
    where += ' AND p.manufacturer IN (?)'
    params.push(search.manufacturers)
  }
  if (search.minPrice !== null) {
    where += ' AND p.product_price >= ?'
    params.push(search.minPrice)
  }
  if (search.maxPrice !== null) {
    where += ' AND p.product_price <= ?'
    params.push(search.maxPrice)
  }
  if (search.inStock === true) {
    where += ' AND p.quantity > 0'
  }
  for (const attribute of search.attributes) {
    where += ' AND EXISTS (SELECT 1 FROM product_attribute a WHERE a.product_id = p.product_id AND a.attr_name = ? AND a.attr_value IN (?))'
    params.push(attribute.name, attribute.values)
  }
  return { where: where, params: params }
}

export async function searchProducts(search: ProductSearch) {
  if (search.page < 0) {
    throw new AppException('INVALID_PAGE')
  }
  if (search.size < 1 || search.size > MAX_PAGE_SIZE) {
    throw new AppException('INVALID_PAGE_SIZE')
  }
  if (!Object.hasOwn(SORTS, search.sort)) {
    throw new AppException('INVALID_SORT')
  }
  const condition = await buildCondition(search)
  const products = await findAll(PRODUCT_SQL + condition.where + ' ORDER BY ' + SORTS[search.sort] + ', p.product_id DESC LIMIT ? OFFSET ?', [
    ...condition.params,
    search.size,
    search.page * search.size,
  ])
  const count = await findOne('SELECT COUNT(*) AS total FROM products p JOIN category c ON c.category_id = p.category_id' + condition.where, condition.params)
  const total = count?.total
  return {
    content: await toListItems(products),
    page: search.page,
    size: search.size,
    totalElements: total,
    totalPages: Math.ceil(total / search.size),
  }
}

export async function getTopProducts() {
  const products = await findAll(PRODUCT_SQL + ' WHERE p.is_active = true ORDER BY ' + SORTS.best_selling + ', p.product_id DESC LIMIT ?', [TOP_PRODUCT_LIMIT])
  return await toListItems(products)
}

export async function getProductDetail(productId: number) {
  const product = await findOne('SELECT * FROM products WHERE product_id = ?', [productId])
  if (product === null || !product.is_active) {
    throw new AppException('PRODUCT_NOT_FOUND')
  }
  const images = await findAll('SELECT image_id, img_url FROM images WHERE product_id = ? ORDER BY image_id ASC', [productId])
  const attributes = await findAll('SELECT * FROM product_attribute WHERE product_id = ? ORDER BY sort_order ASC, id ASC', [productId])
  const tiers = await findAll('SELECT * FROM price_tier WHERE product_id = ? ORDER BY min_qty ASC', [productId])
  const categoryPath = await findCategoryPath(product.category_id)
  const breadcrumb = categoryPath.map(toCategoryRef)
  return {
    priceTiers: tiers.map((tier) => ({ minQty: tier.min_qty, unitPrice: tier.unit_price })),
    id: product.product_id,
    sku: product.sku,
    name: product.product_name,
    partNumber: product.part_number,
    manufacturer: product.manufacturer,
    packageType: product.package_type,
    datasheetUrl: product.datasheet_url,
    description: product.description,
    price: product.product_price,
    quantity: product.quantity,
    stockStatus: toStockStatus(product.quantity, await getLowStockThreshold()),
    minOrderQty: product.min_order_qty,
    warrantyMonths: product.warranty_months,
    images: images.map((image) => ({ id: image.image_id, url: image.img_url })),
    attributes: attributes.map((attribute) => ({ name: attribute.attr_name, value: attribute.attr_value, unit: attribute.unit })),
    category: breadcrumb[breadcrumb.length - 1] ?? null,
    breadcrumb: breadcrumb,
  }
}
