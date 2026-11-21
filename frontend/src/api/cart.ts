import { request } from './client'
import type { Cart } from '../types/cart'
import type { MessageResponse } from '../types/auth'

export function getCart(): Promise<Cart> {
  return request<Cart>('GET', '/api/cart')
}

export function addCartItem(productId: number, quantity: number): Promise<MessageResponse> {
  return request<MessageResponse>('POST', '/api/cart/items', { productId: productId, quantity: quantity })
}

export function updateCartItem(cartItemId: number, quantity: number): Promise<MessageResponse> {
  return request<MessageResponse>('PATCH', '/api/cart/items/' + cartItemId, { quantity: quantity })
}

export function removeCartItem(cartItemId: number): Promise<MessageResponse> {
  return request<MessageResponse>('DELETE', '/api/cart/items/' + cartItemId)
}

export function clearCart(): Promise<MessageResponse> {
  return request<MessageResponse>('DELETE', '/api/cart')
}
