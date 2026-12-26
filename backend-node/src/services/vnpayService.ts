import { config } from '../config.ts'
import { execute, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addMinutes, now } from '../utils/dates.ts'
import { buildPaymentUrl, isSignedParam, verifySignature } from '../utils/vnpay.ts'
import type { VnpayParams } from '../utils/vnpay.ts'
import { cancelOrder, writeHistory } from './orderCancelService.ts'

const VN_OFFSET_MINUTES = 7 * 60
const EXPIRE_MINUTES = 15

function ipnResponse(code: string, message: string) {
  return { RspCode: code, Message: message }
}

function toVnpDate(date: Date): string {
  return addMinutes(date, VN_OFFSET_MINUTES).toISOString().replace(/\D/g, '').substring(0, 14)
}

function toVnpAmount(price: number): string {
  return String(Math.round(price * 100))
}

function isSuccess(params: VnpayParams): boolean {
  return params.vnp_ResponseCode === '00' && params.vnp_TransactionStatus === '00'
}

async function findOrderByCode(code: string | null | undefined): Promise<Row | null> {
  return await findOne('SELECT * FROM orders WHERE order_code = ?', [code ?? null])
}

export async function createVnpayUrl(userId: number, orderId: number, clientIp: string) {
  if (config.vnpay.tmnCode === '' || config.vnpay.hashSecret === '') {
    throw new AppException('VNPAY_NOT_CONFIGURED')
  }
  const order = await findOne('SELECT * FROM orders WHERE order_id = ? AND user_id = ?', [orderId, userId])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  if (order.payment_method !== 'VNPAY' || order.payment_status !== 'UNPAID' || order.status !== 'PENDING') {
    throw new AppException('VNPAY_ORDER_INVALID')
  }
  const current = new Date()
  const params: VnpayParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: config.vnpay.tmnCode,
    vnp_Amount: toVnpAmount(order.total_price),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: order.order_code,
    vnp_OrderInfo: 'Thanh toan don hang ' + order.order_code,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: config.vnpay.returnUrl,
    vnp_IpAddr: clientIp,
    vnp_CreateDate: toVnpDate(current),
    vnp_ExpireDate: toVnpDate(addMinutes(current, EXPIRE_MINUTES)),
  }
  return { paymentUrl: buildPaymentUrl(config.vnpay.payUrl, params, config.vnpay.hashSecret) }
}

export async function handleIpn(params: VnpayParams) {
  try {
    return await transaction(async () => {
      if (!verifySignature(params, config.vnpay.hashSecret)) {
        return ipnResponse('97', 'Invalid signature')
      }
      await lockRow('orders', 'order_code', params.vnp_TxnRef ?? null)
      const order = await findOrderByCode(params.vnp_TxnRef)
      if (order === null) {
        return ipnResponse('01', 'Order not found')
      }
      if (toVnpAmount(order.total_price) !== params.vnp_Amount) {
        return ipnResponse('04', 'Invalid amount')
      }
      if (order.payment_status !== 'UNPAID') {
        return ipnResponse('02', 'Order already confirmed')
      }
      await applyResult(order, params)
      return ipnResponse('00', 'Confirm Success')
    })
  } catch (error) {
    console.error(error)
    return ipnResponse('99', 'Unknown error')
  }
}

export async function buildReturnRedirect(params: VnpayParams): Promise<string> {
  if (!verifySignature(params, config.vnpay.hashSecret)) {
    return config.frontendUrl + '/orders?payment=failed'
  }
  const result = isSuccess(params) ? 'success' : 'failed'
  const order = await findOrderByCode(params.vnp_TxnRef)
  if (order === null) {
    return config.frontendUrl + '/orders?payment=' + result
  }
  return config.frontendUrl + '/orders/' + order.order_id + '?payment=' + result
}

async function applyResult(order: Row, params: VnpayParams): Promise<void> {
  const success = isSuccess(params)
  const paymentStatus = success ? 'PAID' : 'FAILED'
  await execute('UPDATE orders SET payment_status = ? WHERE order_id = ?', [paymentStatus, order.order_id])
  await insert('payments', {
    order_id: order.order_id,
    method: 'VNPAY',
    status: paymentStatus,
    amount: order.total_price,
    vnp_txn_ref: params.vnp_TxnRef ?? null,
    vnp_transaction_no: params.vnp_TransactionNo ?? null,
    vnp_bank_code: params.vnp_BankCode ?? null,
    raw_response: buildRawResponse(params),
    created_at: now(),
    paid_at: success ? now() : null,
  })
  if (success) {
    const note = 'Thanh toán VNPay thành công, mã giao dịch ' + (params.vnp_TransactionNo ?? null)
    await writeHistory(order.order_id, order.status, order.status, 'VNPAY', note)
  } else {
    await cancelOrder(order.order_id, 'VNPAY', 'Thanh toán VNPay thất bại, mã lỗi ' + (params.vnp_ResponseCode ?? null))
  }
}

function buildRawResponse(params: VnpayParams): string {
  let raw = ''
  for (const key of Object.keys(params).sort()) {
    if (isSignedParam(key)) {
      raw += key + '=' + params[key] + '&'
    }
  }
  return raw
}
