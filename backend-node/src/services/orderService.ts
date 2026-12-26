import { execute, findAll, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now, toDateText } from '../utils/dates.ts'
import { isBlank, MAX_LINE_TEXT, MAX_NAME, MIN_ADDRESS, MIN_NAME, requireText } from '../utils/inputRules.ts'
import { isValidPhone } from '../utils/orderStatusRules.ts'
import { toPage } from '../utils/page.ts'
import { getUnitPrice } from '../utils/price.ts'
import type { Tier } from '../utils/price.ts'
import { cancelOrder, writeHistory } from './orderCancelService.ts'
import { sendOrderCreated } from './orderEmailService.ts'
import { loadOrderDTO, toOrderSummaryDTO } from './orderMapper.ts'
import { getBank, getFreeShipThreshold, getShippingFee } from './settingsService.ts'
import { decrease } from './stockLedgerService.ts'
import { applyVoucher } from './voucherService.ts'

export interface CreateOrderRequest {
  receiverName: string | null
  receiverPhone: string | null
  shippingAddress: string | null
  paymentMethod: 'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'CASH' | null
  voucherCode: string | null
  addressId: number | null
}

interface Receiver {
  name: string
  phone: string
  address: string
}

export function fixPage(page: number): number {
  return Math.max(page, 0)
}

export function fixSize(size: number): number {
  if (size < 1) {
    return 10
  }
  return Math.min(size, 50)
}

export async function createOrder(email: string, request: CreateOrderRequest) {
  return await transaction(async () => {
    validateRequest(request)
    const user = await findActiveUser(email)
    const receiver = await getReceiver(user, request)
    const cartLines = await findAll('SELECT * FROM shopping_cart WHERE user_id = ?', [user.user_id])
    if (cartLines.length === 0) {
      throw new AppException('CART_EMPTY')
    }
    const lines = await buildLines(cartLines)
    let subtotal = 0
    for (const line of lines) {
      subtotal += line.price * line.quantity
    }
    let discount = 0
    let voucherCode: string | null = null
    if (request.voucherCode !== null && !isBlank(request.voucherCode)) {
      discount = await applyVoucher(request.voucherCode, subtotal)
      voucherCode = request.voucherCode.trim().toUpperCase()
    }
    const shippingFee = await calculateShippingFee(subtotal)
    const createdAt = now()
    const orderCode = await generateOrderCode()
    const orderId = await insert('orders', {
      user_id: user.user_id,
      status: 'PENDING',
      payment_method: request.paymentMethod,
      payment_status: 'UNPAID',
      receiver_name: receiver.name,
      receiver_phone: receiver.phone,
      shipping_address: receiver.address,
      source: 'WEB',
      customer_name: receiver.name,
      customer_phone: receiver.phone,
      deposit_amount: 0,
      shipping_fee: shippingFee,
      discount_amount: discount,
      voucher_code: voucherCode,
      total_price: subtotal - discount + shippingFee,
      order_date: createdAt,
      created_at: createdAt,
      order_code: orderCode,
      needs_assembly: false,
      pickup_at_store: false,
    })
    for (const line of lines) {
      const taken = await decrease(line.product_id, line.quantity, 'SALE', 'ORDER', orderId, user.email, 'Bán hàng đơn ' + orderCode)
      if (!taken) {
        throw new AppException('OUT_OF_STOCK')
      }
    }
    for (const line of lines) {
      await insert('order_detail', { ...line, order_id: orderId })
    }
    for (const cartLine of cartLines) {
      await execute('DELETE FROM shopping_cart WHERE cart_id = ?', [cartLine.cart_id])
    }
    await writeHistory(orderId, null, 'PENDING', user.email, 'Tạo đơn hàng')
    await sendOrderCreated(orderId)
    return await loadOrderDTO(orderId)
  })
}

export async function getMyOrders(email: string, page: number, size: number) {
  const user = await findActiveUser(email)
  const pageNumber = fixPage(page)
  const pageSize = fixSize(size)
  const orders = await findAll('SELECT * FROM orders WHERE user_id = ? ORDER BY order_id DESC LIMIT ? OFFSET ?', [
    user.user_id,
    pageSize,
    pageNumber * pageSize,
  ])
  const count = await findOne('SELECT COUNT(*) AS total FROM orders WHERE user_id = ?', [user.user_id])
  return toPage(orders.map(toOrderSummaryDTO), pageNumber, pageSize, count!.total)
}

export async function getMyOrder(email: string, orderId: number) {
  await findOwnOrder(email, orderId)
  return await loadOrderDTO(orderId)
}

export async function cancelMyOrder(email: string, orderId: number) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOwnOrder(email, orderId)
    if (order.source === 'STAFF' || order.status !== 'PENDING') {
      throw new AppException('ORDER_CANNOT_CANCEL')
    }
    await cancelOrder(orderId, email, 'Khách hàng hủy đơn')
    return await loadOrderDTO(orderId)
  })
}

export async function getPaymentInfo(email: string, orderId: number) {
  const order = await findOwnOrder(email, orderId)
  if (order.payment_method !== 'BANK_TRANSFER') {
    throw new AppException('ORDER_NOT_BANK_TRANSFER')
  }
  const bank = await getBank()
  return {
    bankName: bank.name,
    accountNumber: bank.account,
    accountOwner: bank.owner,
    transferContent: order.order_code,
    amount: order.total_price,
    qrImageUrl:
      'https://img.vietqr.io/image/' + bank.name + '-' + bank.account + '-compact2.png' +
      '?amount=' + Math.trunc(order.total_price) +
      '&addInfo=' + order.order_code,
  }
}

function validateRequest(request: CreateOrderRequest): void {
  if (request.paymentMethod === null || request.paymentMethod === 'CASH') {
    throw new AppException('INVALID_ORDER_INFO')
  }
  if (request.addressId !== null) {
    return
  }
  if (isBlank(request.receiverName) || isBlank(request.shippingAddress)) {
    throw new AppException('INVALID_ORDER_INFO')
  }
  if (!isValidPhone(request.receiverPhone)) {
    throw new AppException('INVALID_PHONE')
  }
  requireText(request.receiverName, 'Tên người nhận', MIN_NAME, MAX_NAME)
  requireText(request.shippingAddress, 'Địa chỉ giao hàng', MIN_ADDRESS, MAX_LINE_TEXT)
}

async function getReceiver(user: Row, request: CreateOrderRequest): Promise<Receiver> {
  if (request.addressId === null) {
    return { name: request.receiverName!.trim(), phone: request.receiverPhone!, address: request.shippingAddress!.trim() }
  }
  const address = await findOne('SELECT * FROM address WHERE address_id = ? AND user_id = ?', [request.addressId, user.user_id])
  if (address === null) {
    throw new AppException('ADDRESS_NOT_FOUND')
  }
  return { name: address.receiver_name.trim(), phone: address.phone, address: address.address_line.trim() }
}

async function findActiveUser(email: string): Promise<Row> {
  const user = await findOne('SELECT * FROM users WHERE email = ?', [email])
  if (user === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  if (user.status === 'BANNED') {
    throw new AppException('USER_BANNED')
  }
  return user
}

async function findOwnOrder(email: string, orderId: number): Promise<Row> {
  const user = await findActiveUser(email)
  const order = await findOne('SELECT * FROM orders WHERE order_id = ? AND user_id = ?', [orderId, user.user_id])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  return order
}

async function buildLines(cartLines: Row[]): Promise<Row[]> {
  const lines: Row[] = []
  for (const cartLine of cartLines) {
    const product = await findOne('SELECT * FROM products WHERE product_id = ?', [cartLine.product_id])
    if (product === null) {
      throw new AppException('PRODUCT_NOT_EXISTED')
    }
    const quantity = cartLine.quantity
    if (quantity < product.min_order_qty) {
      throw new AppException('ORDER_BELOW_MIN_ORDER')
    }
    if (quantity < 1 || product.quantity < quantity) {
      throw new AppException('OUT_OF_STOCK')
    }
    const tiers = await findAll('SELECT * FROM price_tier WHERE product_id = ? ORDER BY min_qty ASC', [product.product_id])
    lines.push({
      product_id: product.product_id,
      quantity: quantity,
      price: getUnitPrice(product.product_price, quantity, tiers as Tier[]),
      warranty_months: product.warranty_months,
      line_type: 'STOCK',
      name: product.product_name,
      fulfillment: 'RESERVED',
    })
  }
  return lines
}

async function calculateShippingFee(subtotal: number): Promise<number> {
  if (subtotal >= (await getFreeShipThreshold())) {
    return 0
  }
  return await getShippingFee()
}

async function generateOrderCode(): Promise<string> {
  const prefix = 'DH' + toDateText(new Date()).replaceAll('-', '') + '-'
  const count = await findOne('SELECT COUNT(*) AS total FROM orders WHERE order_code LIKE ?', [prefix + '%'])
  return prefix + String(count!.total + 1).padStart(4, '0')
}
