import { AppException } from '../errors/AppException.ts'
import { badParam, booleanBody, intBody, textBody } from '../utils/bodyValues.ts'
import { MAX_LINE_TEXT, MAX_SALE_QUANTITY, MAX_STOCK, optionalText, requireMoney, requirePositiveMoney } from '../utils/inputRules.ts'
import { numberBody } from '../utils/params.ts'

export const MAX_IMAGES = 8
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export interface AttributeRequest {
  name: string | null
  value: string | null
  unit: string | null
}

export interface TierRequest {
  minQty: number
  unitPrice: number | null
}

export interface ProductRequest {
  name: string | null
  sku: string | null
  partNumber: string | null
  manufacturer: string | null
  packageType: string | null
  datasheetUrl: string | null
  description: string | null
  price: number | null
  quantity: number | null
  categoryId: number | null
  minOrderQty: number | null
  warrantyMonths: number | null
  clearWarranty: boolean | null
  isActive: boolean | null
  attributes: AttributeRequest[] | null
  priceTiers: TierRequest[] | null
}

function readList(value: unknown, name: string): any[] | null {
  if (value === null || value === undefined) {
    return null
  }
  if (!Array.isArray(value)) {
    throw badParam('Giá trị ' + name + ' phải là danh sách')
  }
  return value
}

function readAttributes(value: unknown): AttributeRequest[] | null {
  const list = readList(value, 'attributes')
  if (list === null) {
    return null
  }
  const attributes: AttributeRequest[] = []
  for (const item of list) {
    attributes.push({ name: textBody(item?.name, 'name'), value: textBody(item?.value, 'value'), unit: textBody(item?.unit, 'unit') })
  }
  return attributes
}

function readTiers(value: unknown): TierRequest[] | null {
  const list = readList(value, 'priceTiers')
  if (list === null) {
    return null
  }
  const tiers: TierRequest[] = []
  for (const item of list) {
    tiers.push({ minQty: intBody(item?.minQty, 'minQty') ?? 0, unitPrice: numberBody(item?.unitPrice, 'unitPrice') })
  }
  return tiers
}

export function readProductRequest(body: any): ProductRequest {
  if (body === null) {
    throw new AppException('PRODUCT_DATA_REQUIRED')
  }
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw badParam('Phần data không đúng định dạng')
  }
  return {
    name: textBody(body.name, 'name'),
    sku: textBody(body.sku, 'sku'),
    partNumber: textBody(body.partNumber, 'partNumber'),
    manufacturer: textBody(body.manufacturer, 'manufacturer'),
    packageType: textBody(body.packageType, 'packageType'),
    datasheetUrl: textBody(body.datasheetUrl, 'datasheetUrl'),
    description: textBody(body.description, 'description'),
    price: numberBody(body.price, 'price'),
    quantity: intBody(body.quantity, 'quantity'),
    categoryId: intBody(body.categoryId, 'categoryId'),
    minOrderQty: intBody(body.minOrderQty, 'minOrderQty'),
    warrantyMonths: intBody(body.warrantyMonths, 'warrantyMonths'),
    clearWarranty: booleanBody(body.clearWarranty, 'clearWarranty'),
    isActive: booleanBody(body.isActive, 'isActive'),
    attributes: readAttributes(body.attributes),
    priceTiers: readTiers(body.priceTiers),
  }
}

export function validateForCreate(data: ProductRequest): void {
  if (data.name === null) {
    throw new AppException('PRODUCT_NAME_INVALID')
  }
  if (data.sku === null) {
    throw new AppException('PRODUCT_SKU_REQUIRED')
  }
  if (data.price === null) {
    throw new AppException('PRODUCT_PRICE_INVALID')
  }
  if (data.quantity === null) {
    throw new AppException('PRODUCT_QUANTITY_INVALID')
  }
  if (data.categoryId === null) {
    throw new AppException('CATEGORY_NOT_EXISTED')
  }
  validateSentFields(data)
}

export function validateSentFields(data: ProductRequest): void {
  validateNameAndSku(data)
  validateNumbers(data)
  optionalText(data.partNumber, 'Mã nhà sản xuất', 100)
  optionalText(data.manufacturer, 'Hãng sản xuất', 100)
  optionalText(data.packageType, 'Kiểu đóng gói', 50)
  optionalText(data.description, 'Mô tả', MAX_LINE_TEXT)
  validateDatasheet(data.datasheetUrl)
  validateAttributes(data.attributes ?? [])
  validatePriceTiers(data.priceTiers ?? [])
}

function validateNameAndSku(data: ProductRequest): void {
  if (data.name !== null && (data.name.trim() === '' || data.name.trim().length > 255)) {
    throw new AppException('PRODUCT_NAME_INVALID')
  }
  if (data.sku !== null && (data.sku.trim() === '' || data.sku.trim().length > 64)) {
    throw new AppException('PRODUCT_SKU_REQUIRED', 'SKU là bắt buộc và tối đa 64 ký tự')
  }
}

function validateNumbers(data: ProductRequest): void {
  if (data.price !== null) {
    if (data.price <= 0) {
      throw new AppException('PRODUCT_PRICE_INVALID')
    }
    requireMoney(data.price, 'Giá bán')
  }
  if (data.quantity !== null && (data.quantity < 0 || data.quantity > MAX_STOCK)) {
    throw new AppException('PRODUCT_QUANTITY_INVALID')
  }
  if (data.minOrderQty !== null && (data.minOrderQty < 1 || data.minOrderQty > MAX_SALE_QUANTITY)) {
    throw new AppException('PRODUCT_MIN_ORDER_INVALID')
  }
  if (data.warrantyMonths !== null && (data.warrantyMonths < 0 || data.warrantyMonths > 120)) {
    throw new AppException('PRODUCT_WARRANTY_INVALID')
  }
}

function validateDatasheet(url: string | null): void {
  if (url === null || url === '') {
    return
  }
  const validStart = url.startsWith('http://') || url.startsWith('https://')
  if (!validStart || url.length > 500) {
    throw new AppException('PRODUCT_DATASHEET_INVALID')
  }
}

function validateAttributes(attributes: AttributeRequest[]): void {
  const usedNames: string[] = []
  for (const attribute of attributes) {
    const name = (attribute.name ?? '').trim()
    const value = (attribute.value ?? '').trim()
    const unit = attribute.unit ?? ''
    if (name === '' || value === '' || name.length > 80 || value.length > 120 || unit.length > 20) {
      throw new AppException('PRODUCT_ATTRIBUTE_INVALID', 'Thông số cần có tên (tối đa 80 ký tự), giá trị (tối đa 120) và đơn vị tối đa 20 ký tự')
    }
    if (usedNames.includes(name.toLowerCase())) {
      throw new AppException('PRODUCT_ATTRIBUTE_INVALID', 'Tên thông số bị trùng: ' + attribute.name)
    }
    usedNames.push(name.toLowerCase())
  }
}

function validatePriceTiers(tiers: TierRequest[]): void {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty)
  let previousQty = 0
  let previousPrice = 0
  for (const tier of sorted) {
    if (tier.minQty < 2 || tier.unitPrice === null || tier.unitPrice <= 0) {
      throw new AppException('PRICE_TIER_INVALID')
    }
    requirePositiveMoney(tier.unitPrice, 'Giá theo số lượng')
    if (previousQty > 0 && (tier.minQty === previousQty || tier.unitPrice >= previousPrice)) {
      throw new AppException('PRICE_TIER_INVALID', 'Bậc giá bị trùng số lượng hoặc giá không giảm dần')
    }
    previousQty = tier.minQty
    previousPrice = tier.unitPrice
  }
}

export function checkTiersBelowBasePrice(tiers: TierRequest[] | null, basePrice: number): void {
  for (const tier of tiers ?? []) {
    if ((tier.unitPrice ?? 0) >= basePrice) {
      throw new AppException('PRICE_TIER_INVALID', 'Giá bậc phải nhỏ hơn giá gốc')
    }
  }
}

function isAllowedImageType(file: Express.Multer.File): boolean {
  return IMAGE_TYPES.includes(file.mimetype) && /\.(jpg|jpeg|png|webp)$/i.test(file.originalname)
}

export function validateImageFiles(files: Express.Multer.File[]): void {
  if (files.length > MAX_IMAGES) {
    throw new AppException('PRODUCT_IMAGE_INVALID', 'Tối đa ' + MAX_IMAGES + ' ảnh')
  }
  for (const file of files) {
    if (file.size > MAX_IMAGE_SIZE) {
      throw new AppException('PRODUCT_IMAGE_INVALID', 'Ảnh ' + file.originalname + ' vượt quá 5MB')
    }
    if (!isAllowedImageType(file)) {
      throw new AppException('PRODUCT_IMAGE_INVALID', 'Ảnh ' + file.originalname + ' phải là jpg, png hoặc webp')
    }
  }
}
