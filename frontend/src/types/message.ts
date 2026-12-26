// Một tin nhắn trong cuộc trò chuyện
export interface ChatMessage {
  id: number
  content: string
  createdAt: string
  fromMe: boolean
  senderName?: string
}

// Một hội thoại trong danh sách của admin
export interface Conversation {
  userId: number
  userName: string
  email: string
  lastMessage: string
  lastAt: string
  unreadCount: number
}

export interface UnreadCount {
  count: number
}
