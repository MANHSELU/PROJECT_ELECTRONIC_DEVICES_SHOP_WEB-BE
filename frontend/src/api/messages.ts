import { request } from './client'
import type { ChatMessage, Conversation, UnreadCount } from '../types/message'

// Phía khách
export function getMyMessages(): Promise<ChatMessage[]> {
  return request<ChatMessage[]>('GET', '/api/messages')
}

export function sendMyMessage(content: string): Promise<ChatMessage> {
  return request<ChatMessage>('POST', '/api/messages', { content: content })
}

export function getMyUnreadCount(): Promise<UnreadCount> {
  return request<UnreadCount>('GET', '/api/messages/unread-count')
}

// Phía admin
export function getConversations(): Promise<Conversation[]> {
  return request<Conversation[]>('GET', '/api/admin/conversations')
}

export function getConversationMessages(userId: number): Promise<ChatMessage[]> {
  return request<ChatMessage[]>('GET', '/api/admin/conversations/' + userId + '/messages')
}

export function sendAdminMessage(userId: number, content: string): Promise<ChatMessage> {
  return request<ChatMessage>('POST', '/api/admin/conversations/' + userId + '/messages', { content: content })
}

export function getAdminUnreadCount(): Promise<UnreadCount> {
  return request<UnreadCount>('GET', '/api/admin/messages/unread-count')
}
