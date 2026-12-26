import { findAll, findOne, lockRow, transaction } from './db.ts'
import { cancelOrder } from './services/orderCancelService.ts'
import { expireOverdueQuotes } from './services/quoteService.ts'
import { addMinutes, toDateTimeText } from './utils/dates.ts'

const BANK_TRANSFER_MINUTES = 24 * 60
const VNPAY_MINUTES = 15
const ORDER_JOB_INTERVAL = 60 * 1000
const QUOTE_JOB_INTERVAL = 5 * 60 * 1000

async function cancelIfStillUnpaid(orderId: number, note: string): Promise<void> {
  await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOne('SELECT status, payment_status FROM orders WHERE order_id = ?', [orderId])
    if (order !== null && order.status === 'PENDING' && order.payment_status === 'UNPAID') {
      await cancelOrder(orderId, 'system', note)
    }
  })
}

async function cancelExpired(method: string, minutes: number, note: string): Promise<void> {
  const limit = toDateTimeText(addMinutes(new Date(), -minutes))
  const orders = await findAll(
    "SELECT order_id, order_code, source FROM orders WHERE status = 'PENDING' AND payment_method = ? AND payment_status = 'UNPAID' AND created_at < ?",
    [method, limit],
  )
  for (const order of orders) {
    if (order.source === 'STAFF') {
      continue
    }
    try {
      await cancelIfStillUnpaid(order.order_id, note)
    } catch (error: any) {
      console.error('Không hủy được đơn ' + order.order_code + ': ' + error.message)
    }
  }
}

export async function cancelExpiredOrders(): Promise<void> {
  try {
    await cancelExpired('BANK_TRANSFER', BANK_TRANSFER_MINUTES, 'Quá 24 giờ chưa thanh toán')
    await cancelExpired('VNPAY', VNPAY_MINUTES, 'Quá 15 phút chưa thanh toán')
  } catch (error: any) {
    console.error('Không quét được đơn quá hạn thanh toán: ' + error.message)
  }
}

export async function expireQuotes(): Promise<void> {
  try {
    await expireOverdueQuotes()
  } catch (error: any) {
    console.error('Không cập nhật được báo giá hết hạn: ' + error.message)
  }
}

function startJob(job: () => Promise<void>, interval: number): void {
  let running = false
  async function run() {
    if (running) {
      return
    }
    running = true
    await job()
    running = false
  }
  run()
  setInterval(run, interval)
}

export function startJobs(): void {
  startJob(cancelExpiredOrders, ORDER_JOB_INTERVAL)
  startJob(expireQuotes, QUOTE_JOB_INTERVAL)
}
