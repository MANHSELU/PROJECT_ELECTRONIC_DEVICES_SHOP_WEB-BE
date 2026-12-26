import type { ChatMessage } from './message'

export interface StaffUser {
  id: number
  name: string
  role: string
}

export interface StaffChatMember {
  userId: number
  name: string
  role: string
}

export interface StaffChatRoom {
  id: number
  type: 'DIRECT' | 'GROUP'
  name: string
  creatorId: number
  myId: number
  canManage: boolean
  members: StaffChatMember[]
  lastMessage: string
  lastSenderName: string
  lastAt: string
  unreadCount: number
}

export type StaffChatMessage = ChatMessage
