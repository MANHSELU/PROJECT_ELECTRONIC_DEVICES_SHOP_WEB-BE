import type { Row } from '../db.ts'
import { isBlank } from './inputRules.ts'

const NAVY = '#0F2A43'

export function escapeHtml(text: string | null | undefined): string {
  if (text === null || text === undefined) {
    return ''
  }
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

export function formatMoney(money: number | null | undefined): string {
  if (money === null || money === undefined) {
    return '0 đ'
  }
  return money.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' đ'
}

export function paymentMethodName(method: string | null): string {
  if (method === 'BANK_TRANSFER') {
    return 'Chuyển khoản ngân hàng'
  }
  if (method === 'VNPAY') {
    return 'VNPay'
  }
  if (method === 'CASH') {
    return 'Tiền mặt tại cửa hàng'
  }
  return 'Thanh toán khi nhận hàng (COD)'
}

export function statusText(status: string | null): string {
  if (status === 'READY') {
    return 'đã sẵn sàng giao'
  }
  if (status === 'WAITING_STOCK') {
    return 'đang chờ hàng về'
  }
  if (status === 'WAITING_ASSEMBLY') {
    return 'đang chờ lắp ráp'
  }
  if (status === 'ASSEMBLING') {
    return 'đang được lắp ráp'
  }
  if (status === 'SHIPPING') {
    return 'đang được giao'
  }
  if (status === 'DELIVERED') {
    return 'đã giao thành công'
  }
  if (status === 'CANCELLED') {
    return 'đã bị hủy'
  }
  return 'đang chờ xử lý'
}

export function lineName(line: Row): string {
  if (!isBlank(line.name)) {
    return line.name
  }
  return line.product_name ?? ''
}

function startPage(shopName: string, title: string): string {
  return (
    "<div style='font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e0e0e0;'>" +
    "<div style='background:" + NAVY + ";color:#ffffff;padding:16px 24px;'>" +
    "<div style='font-size:20px;font-weight:bold;'>" + escapeHtml(shopName) + '</div>' +
    "<div style='font-size:14px;'>" + escapeHtml(title) + '</div></div>' +
    "<div style='padding:24px;color:#333333;font-size:14px;'>"
  )
}

function endPage(): string {
  return "<p style='color:#999999;font-size:12px;'>Email tự động, vui lòng không trả lời.</p></div></div>"
}

function buildItemsTable(order: Row, lines: Row[]): string {
  let table = "<table style='width:100%;border-collapse:collapse;'>"
  table += "<tr style='background:#f3f4f6;'><th align='left'>Sản phẩm</th>"
  table += "<th>SL</th><th align='right'>Đơn giá</th></tr>"
  for (const line of lines) {
    table += '<tr><td>' + escapeHtml(lineName(line))
    if (!isBlank(line.spec)) {
      table += '<br><small>' + escapeHtml(line.spec) + '</small>'
    }
    table += '</td>'
    table += "<td align='center'>" + line.quantity + '</td>'
    table += "<td align='right'>" + formatMoney(line.price) + '</td></tr>'
  }
  table += '</table>'
  table += '<p>Phí vận chuyển: ' + formatMoney(order.shipping_fee) + '<br>'
  table += '<b>Tổng thanh toán: ' + formatMoney(order.total_price) + '</b></p>'
  return table
}

function buildReceiverInfo(order: Row): string {
  const info =
    '<p><b>Thông tin nhận hàng</b><br>' +
    'Người nhận: ' + escapeHtml(order.receiver_name) + '<br>' +
    'Điện thoại: ' + escapeHtml(order.receiver_phone) + '<br>'
  if (order.pickup_at_store) {
    return info + 'Nhận tại cửa hàng</p>'
  }
  return info + 'Địa chỉ: ' + escapeHtml(order.shipping_address) + '</p>'
}

function buildPaymentInfo(order: Row): string {
  let info = '<p>Phương thức thanh toán: <b>' + paymentMethodName(order.payment_method) + '</b></p>'
  if (order.payment_method === 'BANK_TRANSFER') {
    info += "<p>Nội dung chuyển khoản: <b style='color:" + NAVY + ";'>" + escapeHtml(order.order_code) + '</b></p>'
  }
  return info
}

function buildTrackingInfo(order: Row): string {
  let info = ''
  if (order.shipping_unit) {
    info += '<p>Đơn vị vận chuyển: <b>' + escapeHtml(order.shipping_unit) + '</b></p>'
  }
  if (order.tracking_code) {
    info += '<p>Mã vận đơn: <b>' + escapeHtml(order.tracking_code) + '</b></p>'
  }
  return info
}

export function buildCreatedSubject(shopName: string, order: Row): string {
  return '[' + shopName + '] Xác nhận đơn hàng ' + order.order_code
}

export function buildStatusSubject(shopName: string, order: Row): string {
  return '[' + shopName + '] Đơn hàng ' + order.order_code + ' ' + statusText(order.status)
}

export function buildCreatedBody(shopName: string, order: Row, lines: Row[]): string {
  return (
    startPage(shopName, 'Đặt hàng thành công') +
    '<p>Xin chào ' + escapeHtml(order.receiver_name) + ', cảm ơn bạn đã đặt hàng.</p>' +
    '<p>Mã đơn hàng: <b>' + escapeHtml(order.order_code) + '</b></p>' +
    buildItemsTable(order, lines) +
    buildReceiverInfo(order) +
    buildPaymentInfo(order) +
    endPage()
  )
}

export function buildStatusBody(shopName: string, order: Row, reason: string | null): string {
  let body = startPage(shopName, 'Cập nhật đơn hàng')
  body += '<p>Mã đơn hàng: <b>' + escapeHtml(order.order_code) + '</b></p>'
  body += '<p>Đơn hàng của bạn ' + statusText(order.status) + '.</p>'
  if (order.status === 'SHIPPING') {
    body += buildTrackingInfo(order)
  }
  if (order.status === 'CANCELLED' && !isBlank(reason)) {
    body += '<p>Lý do: ' + escapeHtml(reason) + '</p>'
  }
  return body + endPage()
}

export function buildOtpBody(shopName: string, otp: string): string {
  return (
    startPage(shopName, 'Mã xác nhận OTP') +
    '<p>Mã OTP đặt lại mật khẩu của bạn là:</p>' +
    "<p style='text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;color:" + NAVY + ";'>" + escapeHtml(otp) + '</p>' +
    '<p>Mã có hiệu lực trong 2 phút. Không chia sẻ mã này cho bất kỳ ai.</p>' +
    endPage()
  )
}
