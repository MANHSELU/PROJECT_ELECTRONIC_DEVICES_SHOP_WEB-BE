import { request } from './client'
import type { UnreadCount } from '../types/message'
import type { StaffChatMessage, StaffChatRoom, StaffUser } from '../types/staffChat'

export function getChatStaff(): Promise<StaffUser[]> {
  return request<StaffUser[]>('GET', '/api/admin/chat/staff')
}

export function getChatRooms(): Promise<StaffChatRoom[]> {
  return request<StaffChatRoom[]>('GET', '/api/admin/chat/rooms')
}

export function openDirectChat(userId: number): Promise<StaffChatRoom> {
  return request<StaffChatRoom>('POST', '/api/admin/chat/direct', { userId: userId })
}

export function createChatGroup(name: string, memberIds: number[]): Promise<StaffChatRoom> {
  return request<StaffChatRoom>('POST', '/api/admin/chat/groups', { name: name, memberIds: memberIds })
}

export function getChatMessages(roomId: number): Promise<StaffChatMessage[]> {
  return request<StaffChatMessage[]>('GET', '/api/admin/chat/rooms/' + roomId + '/messages')
}

export function sendChatMessage(roomId: number, content: string): Promise<StaffChatMessage> {
  return request<StaffChatMessage>('POST', '/api/admin/chat/rooms/' + roomId + '/messages', { content: content })
}

export function addChatMembers(roomId: number, userIds: number[]): Promise<StaffChatRoom> {
  return request<StaffChatRoom>('POST', '/api/admin/chat/rooms/' + roomId + '/members', { userIds: userIds })
}

export function removeChatMember(roomId: number, userId: number): Promise<StaffChatRoom> {
  return request<StaffChatRoom>('DELETE', '/api/admin/chat/rooms/' + roomId + '/members/' + userId)
}

export function leaveChatRoom(roomId: number): Promise<void> {
  return request<void>('POST', '/api/admin/chat/rooms/' + roomId + '/leave')
}

export function getChatUnread(): Promise<UnreadCount> {
  return request<UnreadCount>('GET', '/api/admin/chat/unread-count')
}
