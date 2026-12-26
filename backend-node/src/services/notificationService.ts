import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'

const MAX_SIZE = 50

export async function notifyUser(userId: number, title: string, message: string, link: string | null): Promise<void> {
  try {
    await insert('notifications', {
      user_id: userId,
      title: title,
      message: message,
      link: link,
      is_read: false,
      created_at: now(),
    })
  } catch (error: any) {
    console.error('Không tạo được thông báo: ' + error.message)
  }
}

export async function notifyAllAdmins(title: string, message: string, link: string | null): Promise<void> {
  try {
    const admins = await findAll("SELECT user_id FROM users WHERE role = 'ADMIN' ORDER BY user_id ASC")
    for (const admin of admins) {
      await notifyUser(admin.user_id, title, message, link)
    }
  } catch (error: any) {
    console.error('Không tạo được thông báo cho admin: ' + error.message)
  }
}

function toDTO(notification: Row) {
  return {
    id: notification.notification_id,
    title: notification.title,
    message: notification.message,
    link: notification.link,
    read: notification.is_read === true,
    createdAt: notification.created_at,
  }
}

export async function getMyNotifications(userId: number, page: number, size: number) {
  if (page < 0 || size < 1) {
    throw new AppException('NOTIFICATION_PAGING_INVALID')
  }
  if (size > MAX_SIZE) {
    size = MAX_SIZE
  }
  const rows = await findAll('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, notification_id DESC LIMIT ? OFFSET ?', [
    userId,
    size,
    page * size,
  ])
  const total = await findOne('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?', [userId])
  const unread = await findOne('SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = false', [userId])
  const totalElements = total?.total ?? 0
  return {
    items: rows.map(toDTO),
    unreadCount: unread?.total ?? 0,
    page: page,
    size: size,
    totalElements: totalElements,
    totalPages: Math.ceil(totalElements / size),
  }
}

export async function markRead(userId: number, notificationId: number): Promise<void> {
  const notification = await findOne('SELECT * FROM notifications WHERE notification_id = ?', [notificationId])
  if (notification === null || notification.user_id !== userId) {
    throw new AppException('NOTIFICATION_NOT_FOUND')
  }
  await execute('UPDATE notifications SET is_read = true WHERE notification_id = ?', [notificationId])
}

export async function markAllRead(userId: number): Promise<void> {
  await execute('UPDATE notifications SET is_read = true WHERE user_id = ? AND is_read = false', [userId])
}
