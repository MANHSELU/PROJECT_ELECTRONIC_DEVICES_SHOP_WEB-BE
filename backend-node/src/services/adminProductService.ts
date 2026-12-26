import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { intBody, textBody } from '../utils/bodyValues.ts'
import { now } from '../utils/dates.ts'
import { isBlank, MAX_STOCK, requireText } from '../utils/inputRules.ts'
import { checkTiersBelowBasePrice, MAX_IMAGES, readProductRequest, validateForCreate, validateImageFiles, validateSentFields } from './adminProductValidator.ts'
import type { AttributeRequest, ProductRequest, TierRequest } from './adminProductValidator.ts'
import { deleteFromCloudinary, uploadImagesOrFail } from './imageService.ts'
import { decrease, findNewestMovement, increase, recordInitialStock } from './stockLedgerService.ts'

const PRODUCT_SQL = 'SELECT p.*, c.category_name FROM products p LEFT JOIN category c ON c.category_id = p.category_id'

async function toDTO(product: Row) {
  const id = product.product_id
  const images = await findAll('SELECT image_id, img_url FROM images WHERE product_id = ? ORDER BY image_id ASC', [id])
  const attributes = await findAll('SELECT * FROM product_attribute WHERE product_id = ?', [id])
  const tiers = await findAll('SELECT * FROM price_tier WHERE product_id = ? ORDER BY min_qty ASC', [id])
  let category = null
  if (product.category_id !== null) {
    category = { id: product.category_id, name: product.category_name }
  }
  return {
    priceTiers: tiers.map((tier) => ({ minQty: tier.min_qty, unitPrice: tier.unit_price })),
    id: id,
    sku: product.sku,
    name: product.product_name,
    partNumber: product.part_number,
    manufacturer: product.manufacturer,
    packageType: product.package_type,
    datasheetUrl: product.datasheet_url,
    description: product.description,
    price: product.product_price,
    quantity: product.quantity,
    minOrderQty: product.min_order_qty,
    warrantyMonths: product.warranty_months,
    isActive: product.is_active,
    thumbnail: images[0]?.img_url ?? null,
    category: category,
    images: images.map((image) => ({ id: image.image_id, url: image.img_url })),
    attributes: attributes.map((attribute) => ({ name: attribute.attr_name, value: attribute.attr_value, unit: attribute.unit })),
  }
}

async function findProduct(id: number): Promise<Row> {
  const product = await findOne(PRODUCT_SQL + ' WHERE p.product_id = ?', [id])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_FOUND')
  }
  return product
}

async function checkCategory(categoryId: number | null): Promise<void> {
  const category = await findOne('SELECT category_id FROM category WHERE category_id = ?', [categoryId])
  if (category === null) {
    throw new AppException('CATEGORY_NOT_EXISTED')
  }
}

async function checkSkuFree(sku: string | null, productId: number): Promise<void> {
  if (sku === null) {
    return
  }
  const other = await findOne('SELECT product_id FROM products WHERE sku = ? AND product_id <> ?', [sku.trim(), productId])
  if (other !== null) {
    throw new AppException('PRODUCT_SKU_DUPLICATED')
  }
}

function getSentColumns(data: ProductRequest): Row {
  const columns: Row = {
    product_name: data.name === null ? null : data.name.trim(),
    sku: data.sku === null ? null : data.sku.trim(),
    part_number: data.partNumber,
    manufacturer: data.manufacturer,
    package_type: data.packageType,
    datasheet_url: data.datasheetUrl,
    description: data.description,
    product_price: data.price,
    min_order_qty: data.minOrderQty,
    warranty_months: data.warrantyMonths,
    is_active: data.isActive,
    category_id: data.categoryId,
  }
  for (const name of Object.keys(columns)) {
    if (columns[name] === null) {
      delete columns[name]
    }
  }
  if (data.warrantyMonths === null && data.clearWarranty === true) {
    columns.warranty_months = null
  }
  return columns
}

async function saveAttributes(productId: number, attributes: AttributeRequest[]): Promise<void> {
  for (let i = 0; i < attributes.length; i++) {
    await insert('product_attribute', {
      product_id: productId,
      attr_name: attributes[i].name?.trim(),
      attr_value: attributes[i].value?.trim(),
      unit: attributes[i].unit,
      sort_order: i,
    })
  }
}

async function saveTiers(productId: number, tiers: TierRequest[]): Promise<void> {
  for (const tier of tiers) {
    await insert('price_tier', { product_id: productId, min_qty: tier.minQty, unit_price: tier.unitPrice })
  }
}

function checkFieldsAllowedForSale(data: ProductRequest): void {
  const forbidden = [data.price, data.priceTiers, data.isActive, data.categoryId, data.sku]
  for (const value of forbidden) {
    if (value !== null) {
      throw new AppException('PRODUCT_FIELD_FORBIDDEN')
    }
  }
}

export async function getAdminProducts(page: number, size: number, keyword: string | null, categoryId: number | null) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('PRODUCT_PAGING_INVALID')
  }
  const like = '%' + (keyword ?? '').trim() + '%'
  let where = ' WHERE (p.product_name LIKE ? OR p.sku LIKE ?)'
  const params: any[] = [like, like]
  if (categoryId !== null && categoryId !== 0) {
    where += ' AND p.category_id = ?'
    params.push(categoryId)
  }
  const products = await findAll(PRODUCT_SQL + where + ' ORDER BY p.product_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  const count = await findOne('SELECT COUNT(*) AS total FROM products p' + where, params)
  const content = []
  for (const product of products) {
    content.push(await toDTO(product))
  }
  return {
    content: content,
    page: page,
    size: size,
    totalElements: count?.total,
    totalPages: Math.ceil(count?.total / size),
  }
}

export async function getAdminProduct(id: number) {
  return await toDTO(await findProduct(id))
}

export async function createProduct(body: any, images: Express.Multer.File[], actorEmail: string) {
  const data = readProductRequest(body)
  validateForCreate(data)
  const files = images.filter((file) => file.size > 0)
  if (files.length < 1) {
    throw new AppException('PRODUCT_IMAGE_INVALID', 'Cần tải lên ít nhất 1 ảnh')
  }
  validateImageFiles(files)
  await checkCategory(data.categoryId)
  await checkSkuFree(data.sku, 0)
  checkTiersBelowBasePrice(data.priceTiers, data.price ?? 0)
  return await transaction(async () => {
    const quantity = data.quantity ?? 0
    const id = await insert('products', {
      min_order_qty: 1,
      is_active: true,
      ...getSentColumns(data),
      quantity: quantity,
      sold_count: 0,
      created_at: now(),
    })
    await recordInitialStock(id, quantity, actorEmail)
    await saveAttributes(id, data.attributes ?? [])
    await saveTiers(id, data.priceTiers ?? [])
    await uploadImagesOrFail(files, id)
    return await getAdminProduct(id)
  })
}

export async function updateProduct(id: number, body: any, images: Express.Multer.File[], isAdmin: boolean) {
  const data = readProductRequest(body)
  if (!isAdmin) {
    checkFieldsAllowedForSale(data)
  }
  validateSentFields(data)
  const product = await findProduct(id)
  const files = images.filter((file) => file.size > 0)
  validateImageFiles(files)
  const count = await findOne('SELECT COUNT(*) AS total FROM images WHERE product_id = ?', [id])
  if (count?.total + files.length > MAX_IMAGES) {
    throw new AppException('PRODUCT_IMAGE_INVALID', 'Một sản phẩm tối đa 8 ảnh')
  }
  if (data.categoryId !== null) {
    await checkCategory(data.categoryId)
  }
  await checkSkuFree(data.sku, id)
  checkTiersBelowBasePrice(data.priceTiers, data.price ?? product.product_price)
  return await transaction(async () => {
    const columns = getSentColumns(data)
    if (Object.keys(columns).length > 0) {
      await execute('UPDATE products SET ? WHERE product_id = ?', [columns, id])
    }
    if (data.attributes !== null) {
      await execute('DELETE FROM product_attribute WHERE product_id = ?', [id])
      await saveAttributes(id, data.attributes)
    }
    if (data.priceTiers !== null) {
      await execute('DELETE FROM price_tier WHERE product_id = ?', [id])
      await saveTiers(id, data.priceTiers)
    }
    await uploadImagesOrFail(files, id)
    return await getAdminProduct(id)
  })
}

export async function hideProduct(id: number): Promise<void> {
  await findProduct(id)
  await execute('UPDATE products SET is_active = false WHERE product_id = ?', [id])
}

export async function deleteImage(productId: number, imageId: number): Promise<void> {
  await findProduct(productId)
  const image = await findOne('SELECT * FROM images WHERE image_id = ? AND product_id = ?', [imageId, productId])
  if (image === null) {
    throw new AppException('PRODUCT_IMAGE_NOT_FOUND')
  }
  const count = await findOne('SELECT COUNT(*) AS total FROM images WHERE product_id = ?', [productId])
  if (count?.total <= 1) {
    throw new AppException('PRODUCT_LAST_IMAGE')
  }
  await execute('DELETE FROM images WHERE image_id = ?', [imageId])
  await deleteFromCloudinary(image.public_image_url)
}

export async function adjustStock(id: number, body: any, actorEmail: string) {
  const change = intBody(body.quantityChange, 'quantityChange')
  const reasonText = textBody(body.reason, 'reason')
  const product = await findProduct(id)
  if (isBlank(reasonText)) {
    throw new AppException('STOCK_ADJUST_REASON_REQUIRED')
  }
  if (change === null || change === 0) {
    throw new AppException('STOCK_CHANGE_INVALID')
  }
  const reason = requireText(reasonText, 'Lý do', 1, 500)
  if (change > MAX_STOCK - product.quantity) {
    throw new AppException('INPUT_INVALID', 'Tồn kho tối đa ' + MAX_STOCK)
  }
  return await transaction(async () => {
    if (change > 0) {
      await increase(id, change, 'ADJUSTMENT', 'PRODUCT', id, actorEmail, reason)
    } else {
      const taken = await decrease(id, -change, 'ADJUSTMENT', 'PRODUCT', id, actorEmail, reason)
      if (!taken) {
        throw new AppException('STOCK_ADJUST_NEGATIVE')
      }
    }
    return await findNewestMovement(id)
  })
}
