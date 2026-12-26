import { config } from '../config.ts'
import { findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { isBlank } from '../utils/inputRules.ts'
import { buildCreatedBody, buildCreatedSubject, buildStatusBody, buildStatusSubject } from '../utils/orderEmailTemplate.ts'
import { sendHtmlInBackground } from './emailService.ts'
import { notifyAllAdmins, notifyUser } from './notificationService.ts'
import { findOrderLines } from './orderMapper.ts'

async function findOrder(orderId: number): Promise<Row> {
  const order = await findOne('SELECT o.*, u.email FROM orders o LEFT JOIN users u ON u.user_id = o.user_id WHERE o.order_id = ?', [orderId])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  return order
}

async function createOrderNotifications(order: Row): Promise<void> {
  const orderId = order.order_id
  try {
    if (order.user_id !== null) {
      await notifyUser(order.user_id, 'Đặt hàng thành công', 'Đơn hàng #' + orderId + ' của bạn đã được tạo.', '/orders/' + orderId)
    }
    if (order.source !== 'STAFF') {
      await notifyAllAdmins('Có đơn hàng mới', 'Đơn hàng #' + orderId + ' vừa được tạo.', '/admin/orders/' + orderId)
    }
  } catch (error: any) {
    console.error('Không tạo được thông báo đơn mới: ' + error.message)
  }
}

async function createStatusNotification(order: Row): Promise<void> {
  if (order.user_id === null) {
    return
  }
  const orderId = order.order_id
  try {
    const message = 'Đơn hàng #' + orderId + ' chuyển sang trạng thái ' + order.status + '.'
    await notifyUser(order.user_id, 'Đơn hàng được cập nhật', message, '/orders/' + orderId)
  } catch (error: any) {
    console.error('Không tạo được thông báo trạng thái đơn: ' + error.message)
  }
}

export async function sendOrderCreated(orderId: number): Promise<void> {
  const order = await findOrder(orderId)
  if (!isBlank(order.email)) {
    try {
      const lines = await findOrderLines(orderId)
      const subject = buildCreatedSubject(config.shop.name, order)
      sendHtmlInBackground(order.email, subject, buildCreatedBody(config.shop.name, order, lines))
    } catch (error: any) {
      console.error('Không dựng được email đặt hàng: ' + error.message)
    }
  }
  await createOrderNotifications(order)
}

export async function sendStatusChanged(orderId: number, reason: string | null): Promise<void> {
  const order = await findOrder(orderId)
  if (!isBlank(order.email)) {
    try {
      const subject = buildStatusSubject(config.shop.name, order)
      sendHtmlInBackground(order.email, subject, buildStatusBody(config.shop.name, order, reason))
    } catch (error: any) {
      console.error('Không dựng được email trạng thái đơn: ' + error.message)
    }
  }
  await createStatusNotification(order)
}
