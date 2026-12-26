import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { isBlank, MAX_NAME, MIN_NAME, requireText } from '../utils/inputRules.ts'
import { hashPassword, isValidPassword } from '../utils/password.ts'

const DEFAULT_SIZE = 20
const MAX_SIZE = 100
const ROLES = ['GUEST', 'MEMBER', 'ADMIN', 'SALE', 'TECHNICIAN']

export interface StaffRequest {
  name: string | null
  email: string | null
  password: string | null
  role: string | null
}

async function toDTO(user: Row) {
  const orders = await findOne('SELECT COUNT(*) AS total FROM orders WHERE user_id = ?', [user.user_id])
  return {
    user_id: user.user_id,
    user_name: user.user_name,
    email: user.email,
    role: user.role,
    status: user.status,
    is_account_enabled: user.is_account_enabled === true,
    phone: user.phone,
    address: user.address,
    orderCount: orders?.total ?? 0,
  }
}

async function findUser(userId: number): Promise<Row> {
  const user = await findOne('SELECT * FROM users WHERE user_id = ?', [userId])
  if (user === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  return user
}

function parseStatus(status: string): string {
  const value = status.toUpperCase()
  if (value !== 'ACTIVE' && value !== 'BANNED') {
    throw new AppException('INVALID_USER_STATUS')
  }
  return value
}

function parseRole(role: string | null): string {
  const value = (role ?? '').trim().toUpperCase()
  if (!ROLES.includes(value)) {
    throw new AppException('ROLE_INVALID')
  }
  return value
}

function isValidEmail(email: string | null): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email ?? '').trim())
}

export async function getUsers(keyword: string | null, status: string | null, page: number, size: number) {
  if (page < 0) {
    page = 0
  }
  if (size < 1) {
    size = DEFAULT_SIZE
  }
  if (size > MAX_SIZE) {
    size = MAX_SIZE
  }
  const like = '%' + (keyword ?? '').trim() + '%'
  let where = ' WHERE (email LIKE ? OR user_name LIKE ?)'
  const params: any[] = [like, like]
  if (status !== null && !isBlank(status)) {
    where += ' AND status = ?'
    params.push(parseStatus(status))
  }
  const users = await findAll('SELECT * FROM users' + where + ' ORDER BY user_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  const count = await findOne('SELECT COUNT(*) AS total FROM users' + where, params)
  const totalElements = count?.total ?? 0
  const content = []
  for (const user of users) {
    content.push(await toDTO(user))
  }
  return {
    content: content,
    page: page,
    size: size,
    totalElements: totalElements,
    totalPages: Math.ceil(totalElements / size),
  }
}

export async function banUser(userId: number, adminId: number): Promise<void> {
  const user = await findUser(userId)
  if (user.user_id === adminId) {
    throw new AppException('CANNOT_BAN_SELF')
  }
  if (user.role === 'ADMIN') {
    throw new AppException('CANNOT_BAN_ADMIN')
  }
  await execute("UPDATE users SET status = 'BANNED' WHERE user_id = ?", [userId])
}

export async function unbanUser(userId: number): Promise<void> {
  await findUser(userId)
  await execute("UPDATE users SET status = 'ACTIVE' WHERE user_id = ?", [userId])
}

export async function createStaff(request: StaffRequest) {
  if (isBlank(request.name) || !isValidEmail(request.email)) {
    throw new AppException('STAFF_INFO_INVALID')
  }
  const role = parseRole(request.role)
  if (role !== 'SALE' && role !== 'TECHNICIAN') {
    throw new AppException('ROLE_INVALID')
  }
  if (request.password === null || !isValidPassword(request.password)) {
    throw new AppException('INVALID_PASSWORD_SYNTAX')
  }
  const name = requireText(request.name, 'Họ tên', MIN_NAME, MAX_NAME)
  const email = requireText(request.email, 'Email', 5, MAX_NAME)
  const existed = await findOne('SELECT user_id FROM users WHERE email = ?', [email])
  if (existed !== null) {
    throw new AppException('STAFF_EMAIL_EXISTED')
  }
  const id = await insert('users', {
    user_name: name,
    email: email,
    password: await hashPassword(request.password),
    role: role,
    is_account_enabled: true,
    status: 'ACTIVE',
    otp_attempts: 0,
  })
  return await toDTO(await findUser(id))
}

export async function changeRole(userId: number, role: string | null, adminId: number) {
  const user = await findUser(userId)
  if (user.user_id === adminId) {
    throw new AppException('CANNOT_CHANGE_OWN_ROLE')
  }
  if (user.role === 'ADMIN') {
    throw new AppException('CANNOT_CHANGE_ADMIN_ROLE')
  }
  const newRole = parseRole(role)
  if (newRole === 'ADMIN') {
    throw new AppException('CANNOT_GRANT_ADMIN')
  }
  if (newRole === 'GUEST') {
    throw new AppException('ROLE_INVALID')
  }
  await execute('UPDATE users SET role = ? WHERE user_id = ?', [newRole, userId])
  user.role = newRole
  return await toDTO(user)
}
