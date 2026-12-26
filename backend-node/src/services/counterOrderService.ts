import { execute, findAll, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import {
  isBlank,
  MAX_LINE_TEXT,
  MAX_NOTE,
  MAX_SHIPPING_FEE,
  MIN_ADDRESS,
  optionalText,
  requireMoney,
  requirePhone,
  requireText,
  trimOrNull,
} from '../utils/inputRules.ts'
import { NEED_REFUND_SQL } from '../utils/orderSql.ts'
import { writeHistory } from './orderCancelService.ts'
import { sendOrderCreated, sendStatusChanged } from './orderEmailService.ts'
import { copyLine, createProcurement } from './orderLineService.ts'
import { loadOrderDTO } from './orderMapper.ts'
import { addDeposit, hasReceipts, requireShiftForMethod } from './paymentReceiptService.ts'
import type { ReceiptMethod } from './paymentReceiptService.ts'
import { markOrdered } from './quoteService.ts'
import { decrease } from './stockLedgerService.ts'

export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'CASH'

export const PAYMENT_METHODS: PaymentMethod[] = ['COD', 'BANK_TRANSFER', 'VNPAY', 'CASH']

export interface CounterOrderRequest {
  quoteId: number | null
  shippingFee: number | null
  depositAmount: number | null
  needsAssembly: boolean
  paymentMethod: PaymentMethod | null
  pickupAtStore: boolean
  shippingAddress: string | null
  note: string | null
  depositMethod: ReceiptMethod | null
}

export interface UpdateCounterOrderRequest {
  depositAmount: number | null
  needsAssembly: boolean | null
  note: string | null
  shippingAddress: string | null
  paymentMethod: PaymentMethod | null
  pickupAtStore: boolean | null
}

const CREATED_NOTE = 'Tạo đơn tại quầy'
const CUSTOMER_LOOKUP_LIMIT = 10

function isCounterPaymentMethod(method: PaymentMethod | null): boolean {
  return method === 'CASH' || method === 'COD' || method === 'BANK_TRANSFER'
}

function checkAddress(address: string | null): void {
  requireText(address, 'Địa chỉ giao hàng', MIN_ADDRESS, MAX_LINE_TEXT)
}

function checkPaymentForDelivery(pickupAtStore: boolean, method: PaymentMethod | null): void {
  if (pickupAtStore && method === 'COD') {
    throw new AppException('COUNTER_ORDER_DELIVERY_INVALID', 'Khách nhận tại cửa hàng thì không thu hộ khi giao (COD)')
  }
  if (!pickupAtStore && method === 'CASH') {
    throw new AppException('COUNTER_ORDER_DELIVERY_INVALID', 'Giao tận nơi thì không chọn tiền mặt tại cửa hàng')
  }
}

function checkShippingFee(pickupAtStore: boolean, shippingFee: number): void {
  if (pickupAtStore && shippingFee > 0) {
    throw new AppException('COUNTER_ORDER_DELIVERY_INVALID', 'Khách nhận tại cửa hàng thì phí ship bằng 0')
  }
  if (shippingFee > MAX_SHIPPING_FEE) {
    throw new AppException('INPUT_INVALID', 'Phí ship tối đa 10 triệu đồng')
  }
}

function validateRequest(request: CounterOrderRequest): void {
  if (request.quoteId === null) {
    throw new AppException('COUNTER_ORDER_QUOTE_REQUIRED')
  }
  if (!isCounterPaymentMethod(request.paymentMethod)) {
    throw new AppException('COUNTER_ORDER_PAYMENT_INVALID')
  }
  if (!request.pickupAtStore) {
    if (isBlank(request.shippingAddress)) {
      throw new AppException('COUNTER_ORDER_ADDRESS_REQUIRED')
    }
    checkAddress(request.shippingAddress)
  }
  checkPaymentForDelivery(request.pickupAtStore, request.paymentMethod)
  optionalText(request.note, 'Ghi chú', MAX_NOTE)
}

async function generateOrderCode(time: string): Promise<string> {
  const prefix = 'DH' + time.substring(0, 10).replaceAll('-', '') + '-'
  const row = await findOne('SELECT COUNT(*) AS total FROM orders WHERE order_code LIKE ?', [prefix + '%'])
  return prefix + String((row?.total ?? 0) + 1).padStart(4, '0')
}

async function takeAvailableStock(orderId: number, orderCode: string, productId: number, wanted: number, actor: Row): Promise<number> {
  const product = await findOne('SELECT quantity FROM products WHERE product_id = ?', [productId])
  if (product === null || product.quantity < 1) {
    return 0
  }
  const take = Math.min(wanted, product.quantity)
  const taken = await decrease(productId, take, 'SALE', 'ORDER', orderId, actor.email, 'Bán hàng đơn ' + orderCode)
  if (!taken) {
    return 0
  }
  return take
}

async function reserveLine(orderId: number, orderCode: string, line: Row, actor: Row): Promise<boolean> {
  let reserved = 0
  if (line.line_type !== 'CUSTOM') {
    reserved = await takeAvailableStock(orderId, orderCode, line.product_id, line.quantity, actor)
  }
  if (reserved > 0) {
    await copyLine(orderId, line, reserved, line.unit_price, 'RESERVED')
  }
  const missing = line.quantity - reserved
  if (missing > 0) {
    const toOrderLine = await copyLine(orderId, line, missing, line.unit_price, 'TO_ORDER')
    await createProcurement(orderId, toOrderLine, null)
  }
  return missing > 0
}

export async function createCounterOrder(request: CounterOrderRequest, actor: Row) {
  return await transaction(async () => {
    validateRequest(request)
    await lockRow('quote', 'quote_id', request.quoteId)
    const quote = await findOne('SELECT * FROM quote WHERE quote_id = ?', [request.quoteId])
    if (quote === null) {
      throw new AppException('QUOTE_NOT_FOUND')
    }
    const lines = await findAll('SELECT * FROM quote_line WHERE quote_id = ? ORDER BY sort_order ASC, quote_line_id ASC', [quote.quote_id])
    if (lines.length === 0) {
      throw new AppException('COUNTER_ORDER_LINES_REQUIRED')
    }

    let subtotal = 0
    for (const line of lines) {
      subtotal += line.unit_price * line.quantity
    }
    const shippingFee = request.shippingFee ?? 0
    const deposit = request.depositAmount ?? 0
    if (shippingFee < 0 || deposit < 0) {
      throw new AppException('COUNTER_ORDER_AMOUNT_INVALID')
    }
    requireMoney(shippingFee, 'Phí ship')
    requireMoney(deposit, 'Tiền cọc')
    checkShippingFee(request.pickupAtStore, shippingFee)
    const total = subtotal + shippingFee
    if (deposit > total) {
      throw new AppException('COUNTER_ORDER_AMOUNT_INVALID')
    }
    const depositMethod = request.depositMethod ?? 'CASH'
    let depositShift: Row | null = null
    if (deposit > 0) {
      depositShift = await requireShiftForMethod(actor, depositMethod)
    }

    let shippingAddress: string | null = null
    if (!request.pickupAtStore) {
      shippingAddress = trimOrNull(request.shippingAddress)
    }
    const time = now()
    const orderCode = await generateOrderCode(time)
    await markOrdered(quote.quote_id)
    const customerPhone = requirePhone(quote.customer_phone)
    const orderId = await insert('orders', {
      user_id: quote.customer_id,
      source: 'STAFF',
      created_by: actor.user_id,
      status: 'PENDING',
      customer_name: quote.customer_name,
      customer_phone: customerPhone,
      receiver_name: quote.customer_name,
      receiver_phone: customerPhone,
      pickup_at_store: request.pickupAtStore,
      shipping_address: shippingAddress,
      payment_method: request.paymentMethod,
      payment_status: 'UNPAID',
      shipping_fee: shippingFee,
      discount_amount: 0,
      deposit_amount: deposit,
      total_price: total,
      needs_assembly: request.needsAssembly,
      order_note: trimOrNull(request.note),
      order_date: time,
      created_at: time,
      order_code: orderCode,
      quote_id: quote.quote_id,
    })

    let waitingStock = false
    for (const line of lines) {
      if (await reserveLine(orderId, orderCode, line, actor)) {
        waitingStock = true
      }
    }
    let startStatus = 'READY'
    if (waitingStock) {
      startStatus = 'WAITING_STOCK'
    } else if (request.needsAssembly) {
      startStatus = 'WAITING_ASSEMBLY'
    }
    await execute('UPDATE orders SET status = ? WHERE order_id = ?', [startStatus, orderId])
    await writeHistory(orderId, 'PENDING', startStatus, actor.email, CREATED_NOTE)
    if (deposit > 0) {
      await addDeposit(orderId, deposit, depositMethod, depositShift, actor)
    }
    await sendOrderCreated(orderId)
    return await loadOrderDTO(orderId)
  })
}

function changeNeedsAssembly(order: Row, needsAssembly: boolean): void {
  if (order.status === 'ASSEMBLING' || order.status === 'SHIPPING') {
    throw new AppException('ORDER_ASSEMBLY_LOCKED')
  }
  order.needs_assembly = needsAssembly
  if (needsAssembly && order.status === 'READY') {
    order.status = 'WAITING_ASSEMBLY'
  } else if (!needsAssembly && order.status === 'WAITING_ASSEMBLY') {
    order.status = 'READY'
    order.assigned_technician_id = null
  }
}

async function changeDeposit(order: Row, deposit: number): Promise<void> {
  if (deposit < 0 || deposit > order.total_price) {
    throw new AppException('COUNTER_ORDER_AMOUNT_INVALID')
  }
  if (deposit === (order.deposit_amount ?? 0)) {
    return
  }
  if (await hasReceipts(order.order_id)) {
    throw new AppException('DEPOSIT_LOCKED_BY_RECEIPTS')
  }
  order.deposit_amount = deposit
}

export async function updateCounterOrder(orderId: number, request: UpdateCounterOrderRequest, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOne('SELECT * FROM orders WHERE order_id = ?', [orderId])
    if (order === null) {
      throw new AppException('ORDER_NOT_FOUND')
    }
    if (order.source !== 'STAFF') {
      throw new AppException('ORDER_NOT_STAFF')
    }
    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') {
      throw new AppException('ORDER_NOT_EDITABLE')
    }

    const oldPickup = order.pickup_at_store === true
    const pickupAtStore = request.pickupAtStore ?? oldPickup
    if (request.paymentMethod !== null) {
      if (!isCounterPaymentMethod(request.paymentMethod)) {
        throw new AppException('COUNTER_ORDER_PAYMENT_INVALID')
      }
      if (request.paymentMethod !== order.payment_method) {
        checkPaymentForDelivery(pickupAtStore, request.paymentMethod)
      }
      order.payment_method = request.paymentMethod
    }
    if (request.depositAmount !== null) {
      await changeDeposit(order, request.depositAmount)
    }
    if (request.note !== null) {
      order.order_note = optionalText(request.note, 'Ghi chú', MAX_NOTE)
    }

    if (pickupAtStore !== oldPickup) {
      checkPaymentForDelivery(pickupAtStore, order.payment_method)
    }
    let shippingAddress = order.shipping_address
    if (request.shippingAddress !== null) {
      shippingAddress = trimOrNull(request.shippingAddress)
    }
    if (!pickupAtStore && shippingAddress === null) {
      throw new AppException('COUNTER_ORDER_ADDRESS_REQUIRED')
    }
    if (!pickupAtStore && shippingAddress !== order.shipping_address) {
      checkAddress(shippingAddress)
    }

    const oldStatus = order.status
    if (request.needsAssembly !== null && request.needsAssembly !== (order.needs_assembly === true)) {
      changeNeedsAssembly(order, request.needsAssembly)
    }
    await execute(
      'UPDATE orders SET payment_method = ?, deposit_amount = ?, order_note = ?, pickup_at_store = ?, shipping_address = ?,' +
        ' needs_assembly = ?, status = ?, assigned_technician_id = ? WHERE order_id = ?',
      [
        order.payment_method,
        order.deposit_amount,
        order.order_note,
        pickupAtStore,
        shippingAddress,
        order.needs_assembly,
        order.status,
        order.assigned_technician_id,
        orderId,
      ],
    )
    if (order.status !== oldStatus) {
      await writeHistory(orderId, oldStatus, order.status, actor.email, 'Đổi tùy chọn lắp ráp')
      await sendStatusChanged(orderId, null)
    }
    return await loadOrderDTO(orderId)
  })
}

async function countOrders(where: string): Promise<number> {
  const row = await findOne('SELECT COUNT(*) AS total FROM orders WHERE ' + where)
  return row?.total ?? 0
}

export async function getTodo() {
  const procurements = await findOne("SELECT COUNT(*) AS total FROM procurement_item WHERE status IN ('NEED_ORDER', 'ASKED', 'ORDERED')")
  return {
    ordersNeedRefund: await countOrders(NEED_REFUND_SQL),
    webOrdersPending: await countOrders("status = 'PENDING' AND source = 'WEB'"),
    ordersWaitingStock: await countOrders("status = 'WAITING_STOCK'"),
    procurementsOpen: procurements?.total ?? 0,
    ordersReady: await countOrders("status = 'READY'"),
    assemblyQueue: await countOrders("status IN ('WAITING_ASSEMBLY', 'ASSEMBLING')"),
  }
}

export async function searchCustomers(keyword: string | null) {
  const like = '%' + (keyword ?? '').trim() + '%'
  const users = await findAll(
    "SELECT * FROM users WHERE role = 'MEMBER' AND (user_name LIKE ? OR email LIKE ? OR phone LIKE ?) ORDER BY user_id DESC LIMIT ?",
    [like, like, like, CUSTOMER_LOOKUP_LIMIT],
  )
  const result = []
  for (const user of users) {
    result.push({ id: user.user_id, name: user.user_name, email: user.email, phone: user.phone })
  }
  return result
}
