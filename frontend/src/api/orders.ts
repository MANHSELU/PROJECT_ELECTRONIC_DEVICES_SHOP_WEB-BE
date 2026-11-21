import { request } from './client'
import type { CreateOrderRequest, Order, OrderPage, PaymentInfo } from '../types/order'

export function createOrder(data: CreateOrderRequest): Promise<Order> {
  return request<Order>('POST', '/api/orders', data)
}

export function getMyOrders(page: number, size: number): Promise<OrderPage> {
  return request<OrderPage>('GET', '/api/orders?page=' + page + '&size=' + size)
}

export function getOrder(id: number): Promise<Order> {
  return request<Order>('GET', '/api/orders/' + id)
}

export function cancelOrder(id: number): Promise<Order> {
  return request<Order>('PATCH', '/api/orders/' + id + '/cancel')
}

export function getPaymentInfo(id: number): Promise<PaymentInfo> {
  return request<PaymentInfo>('GET', '/api/orders/' + id + '/payment-info')
}

// Lấy link thanh toán VNPay, sau đó chuyển trình duyệt sang link này
export function getVnpayUrl(id: number): Promise<{ paymentUrl: string }> {
  return request<{ paymentUrl: string }>('POST', '/api/orders/' + id + '/vnpay-url')
}
