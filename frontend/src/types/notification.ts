export interface AppNotification {
  id: number
  title: string
  message: string
  link: string
  read: boolean
  createdAt: string
}

export interface NotificationPage {
  items: AppNotification[]
  unreadCount: number
  page: number
  size: number
  totalElements: number
  totalPages: number
}
